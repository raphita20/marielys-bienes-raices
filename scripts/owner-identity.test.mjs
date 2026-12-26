import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_OWNER_USERNAME,
  normalizeOwnerUsername,
  ownerAuthIdentifier,
} from "../lib/owner-identity.mjs";

test("uses the requested username and normalizes case/whitespace", () => {
  assert.equal(DEFAULT_OWNER_USERNAME, "marielysc");
  assert.equal(normalizeOwnerUsername(" MarielysC "), "marielysc");
  assert.equal(
    ownerAuthIdentifier(" MarielysC "),
    "marielysc@cuentas.marielys.invalid",
  );
});
test("rejects addresses, malformed names and ambiguous identifiers", () => {
  for (const value of [
    "",
    "ab",
    "1marielys",
    "marielys@example.com",
    "marielys carvajal",
    "a".repeat(33),
    "../marielysc",
  ]) {
    assert.throws(() => ownerAuthIdentifier(value));
  }
});
