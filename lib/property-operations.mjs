/** @type {readonly ["Alquiler", "Venta"]} */
export const PROPERTY_OPERATIONS = ["Alquiler", "Venta"];

/** Missing operation is only a compatibility fallback for older clients.
 * @param {{ operation?: string }} property
 * @returns {"Alquiler" | "Venta"} */
export function propertyOperation(property) {
  return property.operation === "Venta" ? "Venta" : "Alquiler";
}

/** @param {{ operation?: string }} property */
export function operationPhrase(property) {
  return propertyOperation(property) === "Venta" ? "en venta" : "en alquiler";
}

/** @param {{ operation?: string }} property */
export function priceSuffix(property) {
  return propertyOperation(property) === "Venta" ? "" : "/ mes";
}

/** @param {{ operation?: string }} property */
export function operationStatuses(property) {
  return [
    "Disponible",
    "Reservado",
    propertyOperation(property) === "Venta" ? "Vendido" : "Alquilado",
  ];
}
