import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const config = JSON.parse(
  readFileSync(new URL("../admin-access/vercel.json", import.meta.url), "utf8"),
);

test("admin project is only a redirect to the canonical private panel", () => {
  assert.deepEqual(config.redirects, [
    {
      source: "/",
      destination: "https://marielys-bienes-raices.vercel.app/admin",
      permanent: false,
    },
  ]);
  assert.equal(config.framework, null);
  assert.equal(config.outputDirectory, "public");
  assert.equal(config.env, undefined);
  assert.equal(config.functions, undefined);
});

test("fallback links to the same panel and has no credential form", () => {
  const html = readFileSync(
    new URL("../admin-access/public/index.html", import.meta.url),
    "utf8",
  );
  assert.match(
    html,
    /href="https:\/\/marielys-bienes-raices\.vercel\.app\/admin"/,
  );
  assert.doesNotMatch(html, /<form|<input/i);
  assert.match(html, /noindex, nofollow/);
});
