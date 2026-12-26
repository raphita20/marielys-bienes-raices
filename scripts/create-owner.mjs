// One-time PRIVATE provisioning via the official Supabase Admin API.
// Receives credentials on stdin from the masked PowerShell prompts, not argv/files.
import { createClient } from "@supabase/supabase-js";
import {
  normalizeOwnerUsername,
  ownerAuthIdentifier,
} from "../lib/owner-identity.mjs";

class SetupError extends Error {}

try {
  let input = "";
  for await (const chunk of process.stdin) input += chunk;
  const options = JSON.parse(input.replace(/^\uFEFF/, ""));
  input = "";
  const url = String(options.url ?? "")
    .trim()
    .replace(/\/$/, "");
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url))
    throw new SetupError(
      "Usa la Project URL oficial de Supabase, con HTTPS y dominio supabase.co.",
    );
  let username;
  try {
    username = normalizeOwnerUsername(options.username);
  } catch {
    throw new SetupError("El nombre de usuario no es válido.");
  }
  if (typeof options.password !== "string" || options.password.length < 12)
    throw new SetupError("La contraseña debe tener al menos 12 caracteres.");
  if (typeof options.secretKey !== "string" || !options.secretKey.trim())
    throw new SetupError(
      "Falta la clave privada del proyecto. No uses la clave publishable.",
    );
  const db = createClient(url, options.secretKey.trim(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const { data: existingOwner, error: ownerError } = await db
    .from("site_owner")
    .select("user_id")
    .eq("singleton", true)
    .maybeSingle();
  if (ownerError)
    throw new SetupError(
      "No pudimos consultar site_owner. Revisa la clave privada y ejecuta primero el SQL general.",
    );
  if (existingOwner)
    throw new SetupError(
      "Ya existe una cuenta propietaria asignada. No se reemplazó ni se cambió ninguna contraseña. Revisa esa cuenta antes de continuar.",
    );
  const { data, error } = await db.auth.admin.createUser({
    email: ownerAuthIdentifier(username),
    password: options.password,
    email_confirm: true,
    user_metadata: { username },
  });
  options.password = "";
  options.secretKey = "";
  if (error || !data.user)
    throw new SetupError(
      "No se pudo crear la cuenta. Comprueba los requisitos de contraseña de Supabase y si el usuario ya fue creado. No se modificó ninguna cuenta existente.",
    );
  // INSERT (not upsert) avoids silently replacing an existing owner in a race.
  const { error: assignError } = await db
    .from("site_owner")
    .insert({ singleton: true, user_id: data.user.id });
  if (assignError) {
    console.error(
      "La cuenta se creó, pero no se pudo confirmar la asignación como propietaria.",
    );
    console.error(`Revisa Authentication > Users. UID creado: ${data.user.id}`);
    console.error(
      "No se borró la cuenta ni se reemplazó al propietario. No repitas la creación sin revisar el estado.",
    );
    process.exitCode = 1;
  } else {
    console.log(
      `Cuenta propietaria creada correctamente. Usuario: ${username}`,
    );
    console.log("No necesita correo personal ni confirmaciones por email.");
    console.log(
      "Desactiva los registros públicos en Supabase y configura las dos variables públicas en Vercel.",
    );
    console.log(
      "Después podrá entrar en /admin con su usuario y la contraseña que acabas de establecer.",
    );
  }
} catch (error) {
  // No raw SDK exceptions, passwords, API keys or request payloads are logged.
  console.error(
    error instanceof SyntaxError
      ? "Entrada de configuración no válida."
      : error instanceof SetupError
        ? error.message
        : "No se pudo completar la configuración. Revisa la conexión y la configuración del proyecto.",
  );
  process.exitCode = 1;
}
