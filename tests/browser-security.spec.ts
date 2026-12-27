import { expect, test, type BrowserContext } from "@playwright/test";

const backend = "https://alvjeyewgvsvjciypvdq.supabase.co";
const key = "mc.owner.login-limit.v1";
async function mockAuth(context: BrowserContext, success = false) {
  let signins = 0;
  const logouts: string[] = [];
  await context.route(`${backend}/**`, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/auth/v1/token") {
      signins++;
      if (!success)
        return route.fulfill({
          status: 400,
          contentType: "application/json",
          headers: { "x-supabase-api-version": "2024-01-01" },
          body: JSON.stringify({
            code: "invalid_credentials",
            error_code: "invalid_credentials",
            msg: "Invalid login credentials",
          }),
        });
      const user = {
        id: "00000000-0000-4000-8000-000000000099",
        aud: "authenticated",
        role: "authenticated",
        email: "fixture@testing.invalid",
        app_metadata: {},
        user_metadata: {},
        created_at: "2026-12-26T00:00:00Z",
      };
      const encode = (object: unknown) =>
        Buffer.from(JSON.stringify(object)).toString("base64url");
      const token = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600, iat: Math.floor(Date.now() / 1000), aud: "authenticated", role: "authenticated" })}.fixture-signature`;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          access_token: token,
          refresh_token: "fixture-only-not-a-real-refresh-token",
          expires_in: 3600,
          token_type: "bearer",
          user,
        }),
      });
    }
    if (url.pathname === "/auth/v1/logout") {
      logouts.push(url.searchParams.get("scope") ?? "");
      return route.fulfill({ status: 204 });
    }
    if (url.pathname === "/rest/v1/rpc/is_site_owner")
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: "true",
      });
    if (url.pathname === "/rest/v1/properties")
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: "[]",
      });
    return route.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Blocked by test; never sent to real backend",
      }),
    });
  });
  return {
    get signins() {
      return signins;
    },
    logouts,
  };
}

test("three simulated failures lock this browser for 15 minutes and survive reload", async ({
  page,
  context,
}) => {
  const requests = await mockAuth(context);
  await page.clock.install();
  await page.goto("/admin");
  await page.getByLabel("Tu usuario", { exact: true }).fill("marielysc");
  const other = await context.newPage();
  await other.goto("/admin");
  const button = page.getByRole("button", { name: "Entrar a mis inmuebles" });
  for (let i = 0; i < 3; i++) {
    await page
      .getByLabel("Tu contraseña", { exact: true })
      .fill("Fixture-password-not-real");
    await button.click();
    await expect.poll(() => requests.signins).toBe(i + 1);
    if (i < 2)
      await expect(
        page.locator('.owner-login-form [role="alert"]'),
      ).toContainText(i === 0 ? "quedan 2 intentos" : "queda 1 intento");
  }
  await expect(button).toBeDisabled();
  await expect(page.locator('.owner-login-form [role="alert"]')).toContainText(
    "3 intentos fallidos",
  );
  await expect(
    other.getByRole("button", { name: "Entrar a mis inmuebles" }),
  ).toBeDisabled();
  await page.reload();
  await expect(button).toBeDisabled();
  expect(requests.signins).toBe(3);
  await page.clock.fastForward(15 * 60 * 1000 + 1000);
  await expect(button).toBeEnabled();
  expect(requests.signins).toBe(3);
});

test("successful authorization resets failures and an active tab closes on a browser lock", async ({
  page,
  context,
}) => {
  const requests = await mockAuth(context, true);
  await page.goto("/admin");
  await page.getByLabel("Tu usuario", { exact: true }).fill("marielysc");
  await page.evaluate(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({ failures: 2, startedAt: Date.now(), lockedUntil: 0 }),
      ),
    key,
  );
  await page
    .getByLabel("Tu contraseña", { exact: true })
    .fill("Fixture-password-not-real");
  await page.getByRole("button", { name: "Entrar a mis inmuebles" }).click();
  await expect(
    page.getByRole("heading", { name: "Mis inmuebles", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), key),
  ).toBeNull();
  const other = await context.newPage();
  await other.goto("/admin");
  await other.evaluate(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          failures: 3,
          startedAt: Date.now(),
          lockedUntil: Date.now() + 15 * 60 * 1000,
        }),
      ),
    key,
  );
  await expect(
    page.getByRole("heading", { name: "Mis inmuebles", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator('.owner-login-form [role="alert"]')).toContainText(
    "pausa en este navegador",
  );
  await expect.poll(() => requests.logouts.includes("global")).toBe(true);
});

test("browser security headers protect public pages and the private login", async ({
  request,
}) => {
  for (const path of ["/", "/admin", "/privacidad"]) {
    const response = await request.get(path);
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response.headers()["x-frame-options"]).toBe("DENY");
    expect(response.headers()["referrer-policy"]).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(response.headers()["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(response.headers()["permissions-policy"]).toContain("camera=(self)");
    expect(response.headers()["x-powered-by"]).toBeUndefined();
  }
});
