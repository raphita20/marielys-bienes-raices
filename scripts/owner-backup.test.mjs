import test from "node:test";
import assert from "node:assert/strict";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import {
  createOwnerBackup,
  readOwnerBackup,
  restoreOwnerBackup,
  photoDigest,
  catalogSnapshot,
} from "../lib/owner-backup.mjs";

const id = "00000000-0000-4000-8000-000000000001";
const photo = new Uint8Array(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN1cAAAAASUVORK5CYII=",
    "base64",
  ),
);
const source = "https://example.supabase.co";
const property = {
  id,
  title: "Terreno original",
  description: "Descripción original del inmueble.",
  city: "Portoviejo",
  neighborhood: "Centro",
  type: "Terreno",
  operation: "Venta",
  price: 45000,
  currency: "USD",
  bedrooms: 0,
  bathrooms: 0,
  area: 500,
  status: "Reservado",
  published: true,
  photos: [`${id}/segunda.png`, `${id}/primera.png`],
  created_at: "2026-12-26T00:00:00+00:00",
};
function fakeStore() {
  let records = [structuredClone(property)];
  const images = new Map(property.photos.map((path) => [path, photo.slice()]));
  return {
    images,
    setRecords(value) {
      records = structuredClone(value);
    },
    async list() {
      return structuredClone(records);
    },
    async readPhoto(path) {
      if (!images.has(path)) throw new Error("missing photo");
      return new Blob([images.get(path)], { type: "image/png" });
    },
    async restorePhoto(path, file, digest) {
      if (images.has(path) && (await photoDigest(images.get(path))) === digest)
        return { path, created: false };
      const target = images.has(path)
        ? path.replace(".png", "-recovered.png")
        : path;
      images.set(target, new Uint8Array(await file.arrayBuffer()));
      return { path: target, created: true };
    },
    async restoreProperties(value, hideOthers, expected) {
      if (catalogSnapshot(records) !== catalogSnapshot(expected))
        throw new Error("concurrent edit");
      const ids = new Set(value.map((p) => p.id));
      records = [
        ...structuredClone(value),
        ...records
          .filter((p) => !ids.has(p.id))
          .map((p) => (hideOthers ? { ...p, published: false } : p)),
      ];
    },
    async removePhotos(paths) {
      for (const path of paths) images.delete(path);
    },
  };
}
function editArchive(bytes, edit, options = { level: 0 }) {
  const files = unzipSync(bytes);
  const manifest = JSON.parse(strFromU8(files["manifest.json"]));
  edit(files, manifest);
  files["manifest.json"] = strToU8(JSON.stringify(manifest));
  return zipSync(files, options);
}

test("complete ZIP round trip recovers metadata, original photo bytes and cover order", async () => {
  const store = fakeStore();
  const original = await store.list();
  const { bytes } = await createOwnerBackup(store, { projectUrl: source });
  assert.deepEqual(await store.list(), original);
  const backup = await readOwnerBackup(bytes, { projectUrl: source });
  assert.deepEqual(backup.manifest.properties, original);
  store.setRecords([]);
  store.images.clear();
  await restoreOwnerBackup(backup, store);
  assert.deepEqual(await store.list(), original);
  for (const path of property.photos)
    assert.deepEqual(store.images.get(path), photo);
});
test("recovery preserves newer listings unless hiding them is explicitly requested", async () => {
  const store = fakeStore();
  const { bytes } = await createOwnerBackup(store, { projectUrl: source });
  const backup = await readOwnerBackup(bytes, { projectUrl: source });
  const later = {
    ...property,
    id: "00000000-0000-4000-8000-000000000002",
    title: "Inmueble posterior",
    photos: [],
    published: false,
  };
  store.setRecords([
    { ...property, price: 60000 },
    { ...later, published: true, photos: [`${later.id}/cover.png`] },
  ]);
  await restoreOwnerBackup(backup, store);
  assert.equal((await store.list())[1].published, true);
  await restoreOwnerBackup(backup, store, { hideOthers: true });
  assert.equal((await store.list())[1].published, false);
  assert.equal((await store.list())[0].price, 45000);
});
test("wrong project, preview files, missing/modified photos and invalid data are rejected before writes", async () => {
  const store = fakeStore();
  const { bytes } = await createOwnerBackup(store, { projectUrl: source });
  await assert.rejects(
    readOwnerBackup(bytes, { projectUrl: "https://other.supabase.co" }),
  );
  for (const edit of [
    (_files, m) => {
      m.preview = true;
    },
    (files) => {
      delete files[`photos/${property.photos[0]}`];
    },
    (files) => {
      files[`photos/${property.photos[0]}`] = photo.slice(0, 10);
    },
    (_files, m) => {
      m.properties[0].price = -5;
    },
    (_files, m) => {
      m.properties[0].photos[0] = "../evil.png";
    },
    (_files, m) => {
      m.properties.push(m.properties[0]);
    },
    (_files, m) => {
      m.properties[0].password = "not allowed";
    },
    (files) => {
      files["extra.js"] = strToU8("unwanted");
    },
  ])
    await assert.rejects(
      readOwnerBackup(editArchive(bytes, edit), { projectUrl: source }),
    );
  await assert.rejects(
    readOwnerBackup(
      editArchive(bytes, () => {}, { level: 6 }),
      { projectUrl: source },
    ),
  );
  assert.deepEqual(await store.list(), [property]);
});
test("a missing source photo or concurrent catalog change never generates a partial successful backup", async () => {
  const store = fakeStore();
  store.images.delete(property.photos[0]);
  await assert.rejects(createOwnerBackup(store, { projectUrl: source }));
  const changed = fakeStore();
  let reads = 0;
  const list = changed.list;
  changed.list = async () => {
    if (++reads > 1) changed.setRecords([{ ...property, price: 47000 }]);
    return list();
  };
  await assert.rejects(
    createOwnerBackup(changed, { projectUrl: source }),
    /catálogo cambió/,
  );
});
test("an uncertain metadata response never deletes photos that could already be referenced", async () => {
  const store = fakeStore();
  const { bytes } = await createOwnerBackup(store, { projectUrl: source });
  const backup = await readOwnerBackup(bytes, { projectUrl: source });
  store.setRecords([]);
  store.images.clear();
  const save = store.restoreProperties;
  store.restoreProperties = async (...args) => {
    await save(...args);
    throw new Error("network response lost");
  };
  await assert.rejects(restoreOwnerBackup(backup, store), /confirmar/);
  assert.equal(store.images.size, 2);
  assert.equal((await store.list()).length, 1);
});

test("a catalogue change after review is rejected before uploading any photo", async () => {
  const store = fakeStore();
  const { bytes } = await createOwnerBackup(store, { projectUrl: source });
  const backup = await readOwnerBackup(bytes, { projectUrl: source });
  const reviewed = await store.list();
  store.setRecords([{ ...property, price: 49000 }]);
  let uploads = 0;
  store.restorePhoto = async () => {
    uploads++;
    throw new Error("must not run");
  };
  await assert.rejects(
    restoreOwnerBackup(backup, store, {
      expectedCatalog: reviewed,
      hideOthers: true,
    }),
    /después de revisar/,
  );
  assert.equal(uploads, 0);
  assert.equal((await store.list())[0].price, 49000);
});
