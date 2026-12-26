import { getSupabase, photoUrl, type Property } from "./supabase";

export interface OwnerStore {
  list(): Promise<Property[]>;
  save(property: Property, isNew: boolean): Promise<Property>;
  upload(id: string, file: File): Promise<string>;
  savePhotos(id: string, photos: string[]): Promise<void>;
  removePhotos(paths: string[]): Promise<void>;
  remove(property: Property): Promise<void>;
  imageUrl(path: string): string;
}

// Every operation uses the signed-in user's public client, never a service key.
// Supabase RLS remains the authorization boundary.
export function createOwnerStore(): OwnerStore {
  const db = getSupabase();
  return {
    async list() {
      const { data, error } = await db
        .from("properties")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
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
  };
}
