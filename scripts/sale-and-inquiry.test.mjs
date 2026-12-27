import test from "node:test";
import assert from "node:assert/strict";
import {
  propertyOperation,
  operationPhrase,
  operationStatuses,
  priceSuffix,
} from "../lib/property-operations.mjs";
import { propertyTitle } from "../lib/catalog-utils.mjs";
import { buildOwnerInquiry, PRIVACY_VERSION } from "../lib/owner-inquiry.mjs";

test("sale and rental prices, statuses and generic titles remain distinct", () => {
  assert.equal(propertyOperation({}), "Alquiler");
  for (const operation of ["Venta", "Alquiler"]) {
    const p = {
      operation,
      title: "Terreno",
      neighborhood: "Centro",
      city: "Portoviejo",
      bedrooms: 0,
    };
    assert.equal(
      operationPhrase(p),
      operation === "Venta" ? "en venta" : "en alquiler",
    );
    assert.equal(priceSuffix(p), operation === "Venta" ? "" : "/ mes");
    assert.deepEqual(operationStatuses(p), [
      "Disponible",
      "Reservado",
      operation === "Venta" ? "Vendido" : "Alquilado",
    ]);
    assert.equal(propertyTitle(p), `Terreno ${operationPhrase(p)} en Centro`);
  }
});

const data = {
  name: "Persona de prueba",
  phone: "+593 98 123 4567",
  purpose: "Venta",
  type: "Casa",
  location: "Portoviejo, Centro",
  consent: "yes",
};
test("WhatsApp inquiry includes only provided information and explicit consent", () => {
  const message = buildOwnerInquiry(data, "https://example.test/privacidad");
  assert.match(message, /vender mi propiedad/);
  assert.match(message, /Nombre: Persona de prueba/);
  assert.ok(message.includes(PRIVACY_VERSION));
  assert.match(message, /autorizo el tratamiento/);
  assert.doesNotMatch(message, /Habitaciones:|Precio estimado/);
  assert.match(
    buildOwnerInquiry(
      { ...data, purpose: "Alquiler", price: "400" },
      "https://example.test/privacidad",
    ),
    /400 \/ mes/,
  );
  const land = buildOwnerInquiry(
    {
      ...data,
      type: "Terreno",
      bedrooms: "2",
      builtArea: "80",
      landArea: "500",
    },
    "https://example.test/privacidad",
  );
  assert.doesNotMatch(land, /Habitaciones:|Construcción|Terreno \(m²\)/);
  assert.doesNotMatch(
    buildOwnerInquiry(
      { ...data, landArea: "200", builtArea: "150" },
      "https://example.test/privacidad",
    ),
    /Terreno \(m²\)|Construcción/,
  );
});

test("invalid data and missing consent cannot prepare a message", () => {
  for (const invalid of [
    { consent: "" },
    { name: " " },
    { phone: "1" },
    { phone: "example.test" },
    { location: "" },
    { purpose: "Otro" },
    { type: "Otro" },
    { price: "-1" },
    { bedrooms: "1.5" },
  ]) {
    assert.throws(() =>
      buildOwnerInquiry(
        { ...data, ...invalid },
        "https://example.test/privacidad",
      ),
    );
  }
});
