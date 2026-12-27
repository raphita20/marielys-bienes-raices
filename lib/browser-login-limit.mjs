// Convenience control for this browser only, NOT server-side abuse prevention.
export const LOGIN_LIMIT_KEY = "mc.owner.login-limit.v1";
export const LOGIN_LIMIT_EVENT = "mc-owner-login-limit";
export const MAX_LOGIN_FAILURES = 3;
export const LOGIN_LOCK_MS = 15 * 60 * 1000;
let fallback = null;
let storageFailed = false;

/** @param {Storage | null} storage @param {number} [now] */
export function readLoginLimit(storage, now = Date.now()) {
  let value;
  try {
    value =
      storage && !storageFailed
        ? JSON.parse(storage.getItem(LOGIN_LIMIT_KEY) || "null")
        : fallback;
  } catch {
    value = fallback;
  }
  if (
    !value ||
    !Number.isInteger(value.failures) ||
    value.failures < 0 ||
    value.failures > 3 ||
    !Number.isFinite(value.startedAt) ||
    !Number.isFinite(value.lockedUntil)
  )
    return { failures: 0, startedAt: now, lockedUntil: 0 };
  if (value.lockedUntil > now) return value;
  if (value.lockedUntil || now - value.startedAt >= LOGIN_LOCK_MS)
    return { failures: 0, startedAt: now, lockedUntil: 0 };
  return value;
}

/** @param {Storage | null} storage @param {number} [now] */
export function recordLoginFailure(storage, now = Date.now()) {
  const current = readLoginLimit(storage, now);
  if (current.lockedUntil > now) return current;
  const failures = current.failures + 1;
  const next = {
    failures,
    startedAt: current.startedAt,
    lockedUntil: failures >= MAX_LOGIN_FAILURES ? now + LOGIN_LOCK_MS : 0,
  };
  fallback = next;
  try {
    storage?.setItem(LOGIN_LIMIT_KEY, JSON.stringify(next));
  } catch {
    storageFailed = true;
  }
  return next;
}

/** @param {Storage | null} storage */
export function clearLoginFailures(storage) {
  fallback = null;
  storageFailed = false;
  try {
    storage?.removeItem(LOGIN_LIMIT_KEY);
  } catch {
    /* In-memory state is cleared too. */
  }
}

export function loginLimitStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
