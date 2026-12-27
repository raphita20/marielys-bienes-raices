/** @type {readonly ["Departamento", "Casa", "Local", "Oficina", "Terreno"]} */
export const PROPERTY_TYPES = [
  "Departamento",
  "Casa",
  "Local",
  "Oficina",
  "Terreno",
];

/** Keep older listings compatible without rewriting their stored data.
 * @param {import('./supabase').Property['type']} type
 * @returns {Exclude<import('./supabase').Property['type'], 'Apartamento'>}
 */
export function propertyTypeLabel(type) {
  return type === "Apartamento" ? "Departamento" : type;
}
