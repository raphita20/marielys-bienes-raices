import { PROPERTY_TYPES } from "./property-types.mjs";

export const PRIVACY_VERSION = "26 de diciembre de 2026";

/** Build a message locally. No network calls or persistent storage.
 * @param {Record<string, string>} data @param {string} policyUrl */
export function buildOwnerInquiry(data, policyUrl) {
  const text = (key, max) =>
    (data[key] || "").trim().replace(/\s+/g, " ").slice(0, max);
  const name = text("name", 100);
  const phone = text("phone", 30);
  const location = text("location", 150);
  if (
    !name ||
    !location ||
    !/^[+\d\s().-]+$/.test(phone) ||
    !/^\d{7,15}$/.test(phone.replace(/\D/g, ""))
  )
    throw new Error("Revisa tu nombre, teléfono y la ubicación del inmueble.");
  if (
    !["Venta", "Alquiler"].includes(data.purpose) ||
    !PROPERTY_TYPES.some((type) => type === data.type)
  )
    throw new Error("Selecciona qué deseas hacer y el tipo de propiedad.");
  if (data.consent !== "yes")
    throw new Error("Acepta la política de privacidad para continuar.");
  const lines = [
    "Hola Marielys, quiero " +
      (data.purpose === "Venta"
        ? "vender mi propiedad"
        : "poner mi propiedad en alquiler") +
      " contigo.",
    `Nombre: ${name}`,
    `Teléfono: ${phone}`,
    `Operación: ${data.purpose}`,
    `Tipo de propiedad: ${data.type}`,
    `Ciudad y sector: ${location}`,
  ];
  for (const [key, label, max] of [
    ["bedrooms", "Habitaciones", 100],
    ["price", "Precio estimado (USD)", 999999999],
    ["landArea", "Terreno (m²)", 1000000],
    ["builtArea", "Construcción (m²)", 1000000],
  ]) {
    if (data.type === "Terreno" && ["bedrooms", "builtArea"].includes(key))
      continue;
    const value = text(key, 20);
    if (!value) continue;
    const number = Number(value);
    if (
      !Number.isFinite(number) ||
      number < (key === "price" ? 1 : 0) ||
      number > Number(max) ||
      (key === "bedrooms" && !Number.isInteger(number))
    )
      throw new Error(
        "Revisa los valores de precio, habitaciones y superficie.",
      );
    lines.push(
      `${label}: ${number}${key === "price" && data.purpose === "Alquiler" ? " / mes" : ""}`,
    );
  }
  const features = text("features", 1200);
  if (features) lines.push(`Características: ${features}`);
  lines.push(
    `He leído la política de privacidad (${PRIVACY_VERSION}) y autorizo el tratamiento de estos datos para atender esta solicitud. ${policyUrl}`,
  );
  return lines.join("\n");
}
