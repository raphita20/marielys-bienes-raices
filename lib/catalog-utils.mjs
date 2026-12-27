import { operationPhrase } from "./property-operations.mjs";

/** @param {string} value */
export function normalizeLocation(value) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("es")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** @param {string} value */
export function formatCity(value) {
  const words = value
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es")
    .split(" ");
  return words
    .map((word, index) =>
      index && ["de", "del", "la", "las", "los", "el", "y"].includes(word)
        ? word
        : word.replace(/^\p{L}/u, (letter) => letter.toLocaleUpperCase("es")),
    )
    .join(" ");
}

/** @param {string[]} cities */
export function uniqueCities(cities) {
  const found = new Map();
  for (const city of cities) {
    const key = normalizeLocation(city);
    if (key && !found.has(key)) found.set(key, formatCity(city));
  }
  return [...found.values()].sort((a, b) => a.localeCompare(b, "es"));
}

/** Bounded typo tolerance: one insertion/deletion/substitution or adjacent swap.
 * @param {string} a @param {string} b */
function oneEditApart(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    const diff = [];
    for (let i = 0; i < a.length; i++)
      if (a[i] !== b[i]) {
        diff.push(i);
        if (diff.length > 2) return false;
      }
    return (
      diff.length <= 1 ||
      (diff.length === 2 &&
        diff[1] === diff[0] + 1 &&
        a[diff[0]] === b[diff[1]] &&
        a[diff[1]] === b[diff[0]])
    );
  }
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  let i = 0,
    j = 0,
    skipped = false;
  while (i < short.length && j < long.length) {
    if (short[i] === long[j]) {
      i++;
      j++;
    } else {
      if (skipped) return false;
      skipped = true;
      j++;
    }
  }
  return true;
}

/** @param {string} query @param {string} city @param {string} [neighborhood] */
export function locationMatches(query, city, neighborhood = "") {
  const normalized = normalizeLocation(query);
  if (!normalized) return true;
  const words = normalizeLocation(`${city} ${neighborhood}`).split(" ");
  return normalized
    .split(" ")
    .every((token) =>
      words.some(
        (word) =>
          word === token ||
          (token.length >= 3 ? word.includes(token) : word.startsWith(token)) ||
          (token.length >= 5 && word.length >= 5 && oneEditApart(token, word)),
      ),
    );
}

/** @param {number} count @param {string} singular @param {string} plural */
export function countLabel(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Improve only generic public titles; preserve original owner data.
 * @param {import('./supabase').Property} property */
export function propertyTitle(property) {
  const original = property.title.trim().replace(/\s+/g, " ");
  const normalized = normalizeLocation(original);
  const generic =
    /^(departamento|apartamento|casa|local|oficina|suite|terreno)( (en|de) (alquiler|venta|lujo))?$/.exec(
      normalized,
    );
  if (!generic) return original;
  const type =
    generic[1] === "apartamento"
      ? "Departamento"
      : generic[1][0].toUpperCase() + generic[1].slice(1);
  const area =
    property.neighborhood.trim().replace(/\s+/g, " ").replace(/\s+,/g, ",") ||
    formatCity(property.city);
  if (normalized.endsWith("lujo"))
    return `${type} de lujo ${operationPhrase(property)} en ${area}`;
  const rooms =
    property.bedrooms > 0
      ? ` de ${countLabel(property.bedrooms, "habitación", "habitaciones")}`
      : "";
  return `${type}${rooms} ${operationPhrase(property)} en ${area}`;
}
