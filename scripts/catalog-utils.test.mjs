import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeLocation,
  uniqueCities,
  locationMatches,
  countLabel,
  propertyTitle,
} from "../lib/catalog-utils.mjs";

test("locations ignore case, accents, whitespace and punctuation", () => {
  assert.equal(normalizeLocation("  PORTOVIÉJO- "), "portoviejo");
  assert.deepEqual(uniqueCities(["PORTOVIEJO", "Portoviejo", "portoviejo"]), [
    "Portoviejo",
  ]);
  for (const query of [
    "PORTOVIEJO",
    "Portoviejo",
    "portoviejo",
    "portovie",
    "portoviej",
    "portovijeo",
    "portovejo",
    "portovieho",
  ])
    assert.equal(locationMatches(query, "PORTOVIEJO"), true, query);
  assert.equal(
    locationMatches("centro portoviejo", "Portoviejo", "Centro"),
    true,
  );
  assert.equal(locationMatches("Quito", "Portoviejo"), false);
  assert.equal(locationMatches("portxxxxjo", "Portoviejo"), false);
});

test("singular labels and descriptive titles preserve owner data", () => {
  assert.equal(countLabel(1, "baño", "baños"), "1 baño");
  assert.equal(countLabel(2, "habitación", "habitaciones"), "2 habitaciones");
  const property = {
    title: "Casa",
    city: "PORTOVIEJO",
    neighborhood: "Centro",
    bedrooms: 1,
  };
  assert.equal(propertyTitle(property), "Casa de 1 habitación en Centro");
  assert.equal(property.title, "Casa");
  assert.equal(
    propertyTitle({ ...property, title: "Casa junto al parque" }),
    "Casa junto al parque",
  );
});
