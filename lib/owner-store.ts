import { getSupabase, photoUrl, type Property } from "./supabase";

export interface OwnerStore {
  list(): Promise<Property[]>;
  save(property: Property, isNew: boolean): Promise<Property>;
  upload(id: string, file: File): Promise<string>;
  savePhotos(id: string, photos: string[]): Promise<void>;
  removePhotos(paths: string[]): Promise<void>;
  remove(property: Property): Promise<void>;
  imageUrl(path: string): string;
  readPhoto(path: string): Promise<Blob>;
  restorePhoto(
    path: string,
    file: Blob,
    digest: string,
  ): Promise<{ path: string; created: boolean }>;
  restoreProperties(
    properties: Property[],
    hideOthers: boolean,
    expectedCatalog: Property[],
  ): Promise<void>;
}

// Every operation uses the signed-in user's public client, never a service key.
// Supabase RLS remains the authorization boundary.
export function createOwnerStore(): OwnerStore {
  const db = getSupabase();
  return {
    async list() {
      const records: Property[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await db
          .from("properties")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id")
          .range(offset, offset + 499);
        if (error) throw error;
        records.push(...(data ?? []));
        if (!data || data.length < 500) return records;
      }
    },
    async save(property, isNew) {
      const { created_at: _created, ...payload } = property;
      const result = isNew
        ? await db.from("properties").insert(payload).select().single()
        : await db
            .from("properties")
            .update(payload)
            .eq("id", property.id)
            .select()
            .single();
      if (result.error) throw result.error;
      return result.data;
    },
    async upload(id, file) {
      const path = `${id}/${crypto.randomUUID()}.jpg`;
      const { error } = await db.storage
        .from("property-photos")
        .upload(path, file, { contentType: "image/jpeg" });
      if (error) throw error;
      return path;
    },
    async savePhotos(id, photos) {
      const { error } = await db
        .from("properties")
        .update({ photos })
        .eq("id", id)
        .select("id")
        .single();
      if (error) throw error;
    },
    async removePhotos(paths) {
      if (!paths.length) return;
      const { error } = await db.storage.from("property-photos").remove(paths);
      if (error) throw error;
    },
    async remove(property) {
      const { error: hideError } = await db
        .from("properties")
        .update({ published: false })
        .eq("id", property.id)
        .select("id")
        .single();
      if (hideError) throw hideError;
      const { data: files, error: listError } = await db.storage
        .from("property-photos")
        .list(property.id, { limit: 1000 });
      if (listError) throw listError;
      if (files?.length) {
        const { error } = await db.storage
          .from("property-photos")
          .remove(files.map((file) => `${property.id}/${file.name}`));
        if (error) throw error;
      }
      const { error } = await db
        .from("properties")
        .delete()
        .eq("id", property.id)
        .select("id")
        .single();
      if (error) throw error;
    },
    imageUrl: photoUrl,
    async readPhoto(path) {
      const { data, error } = await db.storage
        .from("property-photos")
        .download(path);
      if (error || !data)
        throw new Error(
          "No pudimos descargar una fotografía. No se generó una copia incompleta.",
        );
      return data;
    },
    async restorePhoto(path, file, digest) {
      const { photoDigest } = await import("./owner-backup.mjs");
      const slash = path.lastIndexOf("/");
      const folder = path.slice(0, slash);
      const filename = path.slice(slash + 1);
      const { data: files, error: listError } = await db.storage
        .from("property-photos")
        .list(folder, { search: filename, limit: 1000 });
      if (listError) throw listError;
      let target = path;
      if (files?.some((entry) => entry.name === filename)) {
        const { data, error } = await db.storage
          .from("property-photos")
          .download(path);
        if (error || !data)
          throw new Error(
            "No pudimos comprobar una foto existente. No se sobrescribió.",
          );
        if (
          (await photoDigest(new Uint8Array(await data.arrayBuffer()))) ===
          digest
        )
          return { path, created: false };
        const extension =
          file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
        target = `${folder}/recuperada-${crypto.randomUUID()}.${extension}`;
      }
      const { error } = await db.storage
        .from("property-photos")
        .upload(target, file, { upsert: false, contentType: file.type });
      if (error)
        throw new Error(
          "No se pudo recuperar una foto. Comprueba la conexión y el espacio disponible.",
        );
      return { path: target, created: true };
    },
    async restoreProperties(properties, hideOthers, expectedCatalog) {
      const { error } = await db.rpc("restore_property_catalog", {
        backup_records: properties,
        hide_other_published: hideOthers,
        expected_catalog: expectedCatalog,
      });
      if (error) throw error;
    },
  };
}
