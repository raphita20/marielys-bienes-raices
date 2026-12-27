import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { PROPERTY_TYPES } from "./property-types.mjs";

export const BACKUP_REMINDER_DAYS = 15;
export const MAX_BACKUP_BYTES = 250 * 1024 * 1024;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const FORMAT = "marielys-property-backup";
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
const safePath = (path) =>
  typeof path === "string" &&
  path.length <= 500 &&
  !/[\\:\x00-\x1f]/.test(path) &&
  path.split("/").every((part) => part && part !== "." && part !== "..");

export async function photoDigest(bytes) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new Uint8Array(bytes)),
    ),
  ]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function catalogSnapshot(records) {
  return JSON.stringify(
    [...records]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((record) =>
        Object.fromEntries(
          Object.keys(record)
            .sort()
            .map((key) => [key, record[key]]),
        ),
      ),
  );
}

function validateProperties(records, preview) {
  if (!Array.isArray(records) || records.length > 5000)
    throw new Error("La copia no contiene un catálogo válido.");
  const ids = new Set();
  const allowed = new Set([
    "id",
    "title",
    "description",
    "city",
    "neighborhood",
    "type",
    "operation",
    "price",
    "currency",
    "bedrooms",
    "bathrooms",
    "area",
    "status",
    "published",
    "photos",
    "created_at",
  ]);
  for (const p of records) {
    if (
      !p ||
      Object.keys(p).some((key) => !allowed.has(key)) ||
      typeof p.id !== "string" ||
      !(uuid.test(p.id) || (preview && /^[a-z\d-]{1,80}$/.test(p.id))) ||
      ids.has(p.id)
    )
      throw new Error("Hay identificadores o campos inválidos en la copia.");
    ids.add(p.id);
    for (const [key, min, max] of [
      ["title", 1, 120],
      ["description", 10, 10000],
      ["city", 1, 100],
      ["neighborhood", 0, 100],
    ])
      if (
        typeof p[key] !== "string" ||
        p[key].trim().length < min ||
        p[key].length > max
      )
        throw new Error("Hay textos incompletos o inválidos en la copia.");
    if (
      ![...PROPERTY_TYPES, "Apartamento"].includes(p.type) ||
      !["Venta", "Alquiler"].includes(p.operation) ||
      !["USD", "DOP"].includes(p.currency) ||
      typeof p.published !== "boolean"
    )
      throw new Error("Hay tipos, operaciones o monedas inválidos.");
    if (
      ![
        "Disponible",
        "Reservado",
        p.operation === "Venta" ? "Vendido" : "Alquilado",
      ].includes(p.status)
    )
      throw new Error(
        "La disponibilidad no coincide con la operación del inmueble.",
      );
    for (const [key, min, max] of [
      ["price", 0.01, 999999999],
      ["area", 0.01, 1000000],
      ["bedrooms", 0, 100],
      ["bathrooms", 0, 100],
    ])
      if (
        typeof p[key] !== "number" ||
        !Number.isFinite(p[key]) ||
        p[key] < min ||
        p[key] > max ||
        (["bedrooms", "bathrooms"].includes(key) && !Number.isInteger(p[key]))
      )
        throw new Error("Hay precios o características inválidos.");
    if (
      p.created_at !== undefined &&
      (typeof p.created_at !== "string" ||
        !Number.isFinite(Date.parse(p.created_at)))
    )
      throw new Error("La fecha de publicación no es válida.");
    if (
      !Array.isArray(p.photos) ||
      p.photos.length > 20 ||
      (p.published && !p.photos.length) ||
      new Set(p.photos).size !== p.photos.length
    )
      throw new Error("Hay una galería inválida o incompleta.");
    for (const path of p.photos)
      if (
        !safePath(path) ||
        (!preview &&
          (!path.startsWith(`${p.id}/`) || !/\.(jpe?g|png|webp)$/i.test(path)))
      )
        throw new Error("La copia contiene una ruta de fotografía no válida.");
  }
}

function imageType(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return "image/jpeg";
  if (bytes[0] === 137 && strFromU8(bytes.subarray(1, 4)) === "PNG")
    return "image/png";
  if (
    strFromU8(bytes.subarray(0, 4)) === "RIFF" &&
    strFromU8(bytes.subarray(8, 12)) === "WEBP"
  )
    return "image/webp";
  throw new Error("Una fotografía no es JPG, PNG o WebP válido.");
}

/** @param {import('./owner-store').OwnerStore} store */
export async function createOwnerBackup(
  store,
  { preview = false, projectUrl = "", onProgress = (_message) => {} } = {},
) {
  const properties = await store.list();
  validateProperties(properties, preview);
  const paths = [...new Set(properties.flatMap((p) => p.photos))];
  if (paths.length > 19998)
    throw new Error(
      "El catálogo supera el número de archivos admitido por esta descarga.",
    );
  const files = Object.create(null);
  const photos = [];
  let total = 0;
  for (const [index, path] of paths.entries()) {
    onProgress(`Preparando foto ${index + 1} de ${paths.length}…`);
    const blob = await store.readPhoto(path);
    if (blob.size > MAX_PHOTO_BYTES)
      throw new Error(
        "Una foto supera los 5 MB. No se generó una copia incompleta.",
      );
    const bytes = new Uint8Array(await blob.arrayBuffer());
    total += bytes.byteLength;
    if (total > MAX_BACKUP_BYTES - 10 * 1024 * 1024)
      throw new Error(
        "La copia supera el tamaño admitido por esta descarga. Contacta al administrador para un respaldo completo; no se descargó una copia parcial.",
      );
    const type = imageType(bytes);
    photos.push({
      path,
      size: bytes.byteLength,
      type,
      sha256: await photoDigest(bytes),
    });
    files[`photos/${path}`] = bytes;
  }
  if (catalogSnapshot(properties) !== catalogSnapshot(await store.list()))
    throw new Error(
      "El catálogo cambió mientras preparábamos la copia. Vuelve a descargarla para incluir todos los cambios.",
    );
  const manifest = {
    format: FORMAT,
    version: 1,
    createdAt: new Date().toISOString(),
    preview,
    projectUrl: projectUrl.replace(/\/$/, ""),
    properties,
    photos,
  };
  files["manifest.json"] = strToU8(JSON.stringify(manifest));
  if (files["manifest.json"].length > 10 * 1024 * 1024)
    throw new Error(
      "Los datos del catálogo superan el tamaño admitido por esta descarga.",
    );
  files["LEEME.txt"] = strToU8(
    "COPIA DEL CATÁLOGO DE MARIELYS CARVAJAL\n\nConserva este ZIP completo sin modificarlo. Incluye datos y fotos, con sus comprobaciones de integridad. No incluye contraseñas ni claves privadas.\n\nPara recuperar: entra al panel privado de la misma web, abre Copias de seguridad, selecciona Recuperar una copia y revisa el resumen antes de confirmar. Puedes conservar los anuncios posteriores u ocultarlos para reconstruir el catálogo de esta copia. No se eliminan inmuebles definitivamente.\n\nEl diseño y el código se conservan por separado en el repositorio del proyecto. Si se pierde la infraestructura o la cuenta, el administrador debe reconstruir primero el proyecto y su acceso. Esta copia no restaura cuentas ni configuraciones del proveedor.\n\nLa copia puede contener borradores: guárdala en un lugar privado.\n",
  );
  onProgress("Preparando archivo ZIP…");
  const bytes = zipSync(files, { level: 0 });
  if (bytes.length > MAX_BACKUP_BYTES)
    throw new Error("El archivo supera el tamaño admitido por esta descarga.");
  return { bytes, manifest };
}

/** Read only our uncompressed ZIP format. Validate everything before any upload. */
export async function readOwnerBackup(
  input,
  { preview = false, projectUrl = "" } = {},
) {
  if (input.byteLength > MAX_BACKUP_BYTES)
    throw new Error("La copia supera los 250 MB admitidos.");
  let total = 0;
  const seen = new Set();
  const entries = unzipSync(new Uint8Array(input), {
    filter(file) {
      if (
        !safePath(file.name) ||
        (!["manifest.json", "LEEME.txt"].includes(file.name) &&
          !file.name.startsWith("photos/")) ||
        seen.has(file.name) ||
        file.compression !== 0 ||
        file.size !== file.originalSize ||
        file.originalSize >
          (file.name === "manifest.json" ? 10 * 1024 * 1024 : MAX_PHOTO_BYTES)
      )
        throw new Error(
          "El ZIP tiene archivos no admitidos o repetidos. Usa la copia original descargada del panel.",
        );
      seen.add(file.name);
      total += file.originalSize;
      if (seen.size > 20000 || total > MAX_BACKUP_BYTES)
        throw new Error("El ZIP supera los límites de seguridad.");
      return true;
    },
  });
  if (!entries["manifest.json"])
    throw new Error("El archivo no es una copia del panel de Marielys.");
  const manifest = JSON.parse(strFromU8(entries["manifest.json"]));
  if (
    manifest.format !== FORMAT ||
    manifest.version !== 1 ||
    manifest.preview !== preview ||
    manifest.projectUrl !== projectUrl.replace(/\/$/, "") ||
    !Number.isFinite(Date.parse(manifest.createdAt))
  )
    throw new Error(
      "La copia corresponde a otro proyecto, una demostración o un formato incompatible.",
    );
  validateProperties(manifest.properties, preview);
  const paths = new Set(manifest.properties.flatMap((p) => p.photos));
  if (!Array.isArray(manifest.photos) || manifest.photos.length !== paths.size)
    throw new Error("Faltan fotografías o hay archivos duplicados.");
  for (const photo of manifest.photos) {
    if (!paths.delete(photo.path) || !safePath(photo.path))
      throw new Error("La lista de fotografías no coincide con los inmuebles.");
    const bytes = entries[`photos/${photo.path}`];
    if (
      !bytes ||
      bytes.length !== photo.size ||
      bytes.length > MAX_PHOTO_BYTES ||
      imageType(bytes) !== photo.type ||
      (await photoDigest(bytes)) !== photo.sha256
    )
      throw new Error(
        "Una fotografía falta, está dañada o fue modificada. No se restauró nada.",
      );
  }
  const allowedEntries = new Set([
    "manifest.json",
    "LEEME.txt",
    ...manifest.photos.map((photo) => `photos/${photo.path}`),
  ]);
  if (Object.keys(entries).some((path) => !allowedEntries.has(path)))
    throw new Error("El ZIP contiene archivos ajenos a la copia.");
  return { manifest, entries };
}

/** @param {Awaited<ReturnType<typeof readOwnerBackup>>} backup
 * @param {import('./owner-store').OwnerStore} store
 * @param {{hideOthers?: boolean, onProgress?: (message: string) => void, expectedCatalog?: import('./supabase').Property[]}} [options]
 */
export async function restoreOwnerBackup(
  backup,
  store,
  { hideOthers = false, onProgress = (_message) => {}, expectedCatalog } = {},
) {
  if (!backup.manifest.properties.length)
    throw new Error(
      "Esta copia está vacía; no se ocultó ni modificó ningún inmueble.",
    );
  const current = await store.list();
  const expected = expectedCatalog ?? current;
  if (catalogSnapshot(current) !== catalogSnapshot(expected))
    throw new Error(
      "El catálogo cambió después de revisar la copia. Selecciona nuevamente el ZIP para revisar el resumen actualizado. No se modificó nada.",
    );
  const replacements = new Map();
  const created = [];
  let metadataAttempted = false;
  try {
    for (const [index, photo] of backup.manifest.photos.entries()) {
      onProgress(
        `Recuperando foto ${index + 1} de ${backup.manifest.photos.length}…`,
      );
      const blob = new Blob(
        [new Uint8Array(backup.entries[`photos/${photo.path}`]).buffer],
        { type: photo.type },
      );
      const result = await store.restorePhoto(photo.path, blob, photo.sha256);
      replacements.set(photo.path, result.path);
      if (result.created) created.push(result.path);
    }
    const properties = backup.manifest.properties.map((p) => ({
      ...p,
      photos: p.photos.map((path) => replacements.get(path)),
    }));
    onProgress("Recuperando datos, orden de las fotos y publicaciones…");
    metadataAttempted = true;
    await store.restoreProperties(
      properties,
      hideOthers,
      [...expected].sort((a, b) => a.id.localeCompare(b.id)),
    );
  } catch (error) {
    if (!metadataAttempted && created.length)
      await store.removePhotos(created).catch(() => {});
    if (metadataAttempted)
      throw new Error(
        "No pudimos confirmar la recuperación. Revisa el catálogo antes de repetirla. Conserva el ZIP; no se borraron fotos que pudieran estar en uso.",
      );
    throw error;
  }
}
