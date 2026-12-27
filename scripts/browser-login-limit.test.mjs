import test from "node:test";
import assert from "node:assert/strict";
import {
  LOGIN_LIMIT_KEY,
  LOGIN_LOCK_MS,
  readLoginLimit,
  recordLoginFailure,
  clearLoginFailures,
} from "../lib/browser-login-limit.mjs";

function storage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}
test("three failures persist a fifteen-minute browser lock, without extending it", () => {
  const local = storage();
  const start = 100000;
  assert.equal(recordLoginFailure(local, start).failures, 1);
  assert.equal(recordLoginFailure(local, start + 1000).failures, 2);
  const locked = recordLoginFailure(local, start + 2000);
  assert.equal(locked.lockedUntil, start + 2000 + LOGIN_LOCK_MS);
  assert.equal(
    readLoginLimit(local, start + 5000).lockedUntil,
    locked.lockedUntil,
  );
  assert.equal(
    recordLoginFailure(local, start + 6000).lockedUntil,
    locked.lockedUntil,
  );
  assert.equal(readLoginLimit(local, locked.lockedUntil).failures, 0);
});
test("success resets failures; failures outside the window start a new count", () => {
  const local = storage();
  recordLoginFailure(local, 1000);
  assert.equal(recordLoginFailure(local, 1000 + LOGIN_LOCK_MS).failures, 1);
  clearLoginFailures(local);
  assert.equal(local.getItem(LOGIN_LIMIT_KEY), null);
  assert.equal(readLoginLimit(local, 2000).failures, 0);
});
test("corrupt storage is ignored and a disabled store falls back to memory", () => {
  const local = storage();
  local.setItem(LOGIN_LIMIT_KEY, "not json");
  assert.equal(readLoginLimit(local, 1000).failures, 0);
  const blocked = {
    getItem() {
      throw new Error("disabled");
    },
    setItem() {
      throw new Error("disabled");
    },
    removeItem() {
      throw new Error("disabled");
    },
  };
  clearLoginFailures(blocked);
  for (let i = 0; i < 3; i++) recordLoginFailure(blocked, 1000 + i);
  assert.equal(readLoginLimit(blocked, 2000).failures, 3);
  clearLoginFailures(blocked);
});
