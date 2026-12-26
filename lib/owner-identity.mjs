export const DEFAULT_OWNER_USERNAME = "marielysc";

/** @param {string} value */
export function normalizeOwnerUsername(value) {
  const username = value.trim().toLowerCase();
  if (!/^[a-z][a-z0-9_]{2,31}$/.test(username)) {
    throw new Error(
      "Usa un usuario de 3 a 32 caracteres: letras, números o guion bajo, comenzando con una letra.",
    );
  }
  return username;
}

/**
 * Supabase Auth's password API needs an email-shaped internal identifier.
 * This reserved, non-deliverable alias is not a personal email address.
 * The owner only supplies a username and password; no inbox is needed.
 * @param {string} username
 */
export function ownerAuthIdentifier(username) {
  return `${normalizeOwnerUsername(username)}@cuentas.marielys.invalid`;
}
