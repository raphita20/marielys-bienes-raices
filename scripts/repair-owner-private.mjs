// Local, one-use owner recovery. No passwords or administrative keys are logged.
// Requires an authenticated Supabase CLI. Binds ONLY to the loopback interface.
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { chromium } from "@playwright/test";
import { ownerAuthIdentifier } from "../lib/owner-identity.mjs";

const ref = process.env.OWNER_PROJECT_REF;
const ownerId = process.env.OWNER_USER_ID;
const publicKey = process.env.OWNER_PUBLIC_KEY;
const reportPath = process.env.OWNER_REPAIR_REPORT;
const site = "https://marielys-bienes-raices.vercel.app";
const username = "marielysc";
let stage = "configuration";

function report(data) {
  if (reportPath)
    writeFileSync(
      reportPath,
      JSON.stringify({ ...data, timestamp: new Date().toISOString() }),
      "utf8",
    );
}
function fail() {
  report({ ok: false, stage });
  console.error(JSON.stringify({ ok: false, stage }));
  process.exitCode = 1;
}

try {
  if (
    !/^[a-z]{20}$/.test(ref ?? "") ||
    !/^[a-f\d-]{36}$/i.test(ownerId ?? "") ||
    !publicKey ||
    !reportPath
  )
    throw new Error();
  const url = `https://${ref}.supabase.co`;
  stage = "administrative-access";
  const result = spawnSync(
    "npx.cmd",
    [
      "--yes",
      "supabase@latest",
      "projects",
      "api-keys",
      `--remote=${ref}`,
      "--reveal",
      "--output",
      "json",
    ],
    { shell: true, encoding: "utf8", maxBuffer: 1024 * 1024 },
  );
  if (result.status !== 0) throw new Error();
  const raw = JSON.parse(result.stdout);
  const keys = Array.isArray(raw) ? raw : (raw.api_keys ?? raw.keys ?? []);
  const selected =
    keys.find((k) => k.type === "secret") ??
    keys.find((k) => k.name === "service_role");
  const key = selected?.api_key ?? selected?.key;
  if (!key) throw new Error();
  const authOptions = {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  };
  const admin = createClient(url, key, authOptions);
  stage = "verify-target-owner";
  const [owner, account, count] = await Promise.all([
    admin.from("site_owner").select("user_id").eq("singleton", true).single(),
    admin.auth.admin.getUserById(ownerId),
    admin.from("properties").select("id", { count: "exact", head: true }),
  ]);
  if (
    owner.error ||
    account.error ||
    count.error ||
    owner.data.user_id !== ownerId ||
    account.data.user.email !== ownerAuthIdentifier(username)
  )
    throw new Error();
  const beforeCount = count.count;
  const nonce = randomBytes(24).toString("hex");
  const path = `/setup/${nonce}`;
  let origin = "";
  let inProgress = false;
  let completed = false;

  function json(res, status, data) {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(JSON.stringify(data));
  }

  const server = createServer(async (req, res) => {
    if (req.url !== path || req.headers.host !== new URL(origin).host) {
      json(res, 404, { error: "No disponible." });
      return;
    }
    if (completed) {
      json(res, 410, { error: "Este formulario ya fue utilizado." });
      return;
    }
    if (req.method === "GET") {
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
      });
      res.end(
        `<!doctype html><html lang="es" style="color-scheme:only light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="only light"><title>Configurar acceso de Marielys</title><style>*{box-sizing:border-box}body{font:18px/1.65 'Segoe UI',Arial,sans-serif;background:#faf7f4;color:#242122;margin:0;padding:30px 20px}main{max-width:510px;margin:20px auto;padding:30px;background:#fff;border:1px solid #e1d5cd;border-radius:15px}h1{font-size:30px;line-height:1.25;margin:18px 0}p{color:#494144}.tag{color:#7e3547;font-size:15px;font-weight:700}label{display:block;font-weight:600;margin:22px 0 8px}input{width:100%;padding:14px;font:18px 'Segoe UI',Arial,sans-serif;border:1px solid #95878a;border-radius:7px;min-height:52px}button{padding:15px;width:100%;border:0;border-radius:8px;background:#7e3547;color:#fff;font:600 17px 'Segoe UI',Arial,sans-serif;min-height:54px;margin-top:24px;cursor:pointer}button:disabled{opacity:.6;cursor:wait}small{display:block;font-size:15px;color:#494144}.message{padding:16px;margin-top:20px;border-radius:8px;background:#f1e5de;overflow-wrap:anywhere}.success{background:#edf5ed;color:#31503b}a{color:#7e3547;font-weight:600}input:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #7e3547;outline-offset:3px}</style></head><body><main><span class="tag">CONFIGURACIÓN PRIVADA · SOLO EN ESTA COMPUTADORA</span><h1>Tu acceso, listo para configurar.</h1><p>Usuario: <strong>marielysc</strong></p><p>Elige una contraseña nueva. No se mostrará en el chat ni se guardará en archivos.</p><form id="form"><label for="password">Nueva contraseña</label><input id="password" type="password" autocomplete="new-password" minlength="10" maxlength="72" required><small>Mínimo 10 caracteres. Evita reutilizar la contraseña que compartiste.</small><label for="confirm">Repite la contraseña</label><input id="confirm" type="password" autocomplete="new-password" minlength="10" maxlength="72" required><button id="submit" type="submit">Guardar y comprobar mi acceso</button></form><div id="message" role="status" aria-live="polite"></div><p id="done" hidden><a href="${site}/admin" target="_blank" rel="noreferrer">Abrir el panel privado</a></p><small>Este formulario local caduca en 15 minutos. No borra inmuebles ni fotografías.</small></main><script nonce="${nonce}">const form=document.getElementById('form'),button=document.getElementById('submit'),message=document.getElementById('message');form.addEventListener('submit',async event=>{event.preventDefault();const password=document.getElementById('password'),confirm=document.getElementById('confirm');message.className='message';if(password.value!==confirm.value){message.textContent='Las contraseñas no coinciden. Revísalas.';return;}if(new TextEncoder().encode(password.value).length>72){message.textContent='La contraseña debe ocupar como máximo 72 bytes.';return;}button.disabled=true;message.textContent='Guardando y probando el acceso completo. Espera un momento…';try{const response=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:password.value,confirm:confirm.value})});const result=await response.json();if(!response.ok)throw new Error(result.error||'No pudimos completar la comprobación.');password.value='';confirm.value='';form.hidden=true;message.className='message success';message.textContent='Acceso comprobado correctamente: contraseña guardada, sesión iniciada y panel privado autorizado. Ya puedes ingresar con marielysc y tu nueva contraseña.';document.getElementById('done').hidden=false;}catch(error){message.textContent=error.message;button.disabled=false;}});</script></body></html>`,
      );
      return;
    }
    if (
      req.method !== "POST" ||
      req.headers.origin !== origin ||
      !req.headers["content-type"]?.startsWith("application/json")
    ) {
      json(res, 403, { error: "Solicitud no autorizada." });
      return;
    }
    if (inProgress) {
      json(res, 409, { error: "La comprobación ya está en curso." });
      return;
    }
    let body;
    try {
      let text = "";
      for await (const chunk of req) {
        text += chunk;
        if (Buffer.byteLength(text) > 4096) {
          json(res, 413, { error: "Solicitud demasiado grande." });
          return;
        }
      }
      body = JSON.parse(text);
    } catch {
      json(res, 400, { error: "Solicitud no válida." });
      return;
    }
    if (
      typeof body.password !== "string" ||
      body.password.length < 10 ||
      Buffer.byteLength(body.password, "utf8") > 72 ||
      body.password !== body.confirm
    ) {
      json(res, 400, {
        error:
          "Escribe una contraseña de al menos 10 caracteres, máximo 72 bytes, y repítela igual.",
      });
      return;
    }
    inProgress = true;
    let browser;
    try {
      stage = "official-password-update";
      const updated = await admin.auth.admin.updateUserById(ownerId, {
        password: body.password,
        email_confirm: true,
        user_metadata: { ...account.data.user.user_metadata, username },
      });
      if (updated.error) throw new Error();
      stage = "real-authentication";
      const client = createClient(url, publicKey, authOptions);
      const signed = await client.auth.signInWithPassword({
        email: ownerAuthIdentifier(username),
        password: body.password,
      });
      if (signed.error || signed.data.user?.id !== ownerId) throw new Error();
      stage = "owner-authorization";
      const [role, properties] = await Promise.all([
        client.rpc("is_site_owner"),
        client.from("properties").select("id", { count: "exact", head: true }),
      ]);
      if (
        role.error ||
        role.data !== true ||
        properties.error ||
        properties.count !== beforeCount
      )
        throw new Error();
      stage = "production-browser-login";
      browser = await chromium.launch();
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      await page.goto(`${site}/admin`, { waitUntil: "domcontentloaded" });
      await page.locator('input[autocomplete="username"]').fill(username);
      await page
        .locator('input[autocomplete="current-password"]')
        .fill(body.password);
      await page.locator("button.owner-login-submit").click();
      await page
        .getByRole("heading", { name: "Mis inmuebles", exact: true })
        .waitFor({ timeout: 30000 });
      if (page.url() !== `${site}/admin`) throw new Error();
      // Screenshots contain only the authenticated workspace, never credentials.
      if (process.env.OWNER_REPAIR_SCREENSHOT)
        await page.screenshot({
          path: process.env.OWNER_REPAIR_SCREENSHOT,
          fullPage: true,
        });
      await browser.close();
      browser = undefined;
      await client.auth.signOut();
      completed = true;
      report({
        ok: true,
        apiLogin: true,
        ownerAuthorized: true,
        productionPanel: true,
        username,
        userId: ownerId,
        propertyCountBefore: beforeCount,
        propertyCountAfter: properties.count,
      });
      console.log(
        JSON.stringify({
          ok: true,
          apiLogin: true,
          ownerAuthorized: true,
          productionPanel: true,
          propertyCountUnchanged: true,
        }),
      );
      json(res, 200, { ok: true });
      clearTimeout(expiry);
      setTimeout(() => server.close(() => process.exit(0)), 1500);
    } catch {
      report({ ok: false, stage, accountIdPreserved: true });
      console.error(JSON.stringify({ ok: false, stage }));
      json(res, 500, {
        error: `La comprobación no terminó en la etapa «${stage}». No borres datos ni ejecutes más SQL; vuelve al chat para revisar este resultado.`,
      });
    } finally {
      if (browser) await browser.close().catch(() => {});
      body.password = "";
      body.confirm = "";
      inProgress = false;
    }
  });
  server.listen(0, "127.0.0.1", () => {
    origin = `http://127.0.0.1:${server.address().port}`;
    const target = `${origin}${path}`;
    report({
      ok: false,
      waitingForPrivatePassword: true,
      project: ref,
      userId: ownerId,
    });
    const opened = spawnSync(
      "powershell.exe",
      ["-NoProfile", "-Command", `Start-Process '${target}'`],
      { stdio: "ignore" },
    );
    console.log(
      JSON.stringify({
        ready: true,
        localOnly: true,
        browserOpened: opened.status === 0,
        project: ref,
      }),
    );
  });
  const expiry = setTimeout(
    () => {
      if (!completed && !inProgress) {
        stage = "private-form-expired";
        fail();
        server.close(() => process.exit(1));
      }
    },
    15 * 60 * 1000,
  );
} catch {
  fail();
}
