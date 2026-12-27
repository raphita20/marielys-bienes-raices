"use client";

import { useEffect, useState } from "react";
import { OwnerWorkspace } from "./owner-workspace";
import type { OwnerStore } from "@/lib/owner-store";
import type { Property } from "@/lib/supabase";
import { catalogSnapshot, photoDigest } from "@/lib/owner-backup.mjs";
import "./owner.css";

function createPreviewStore(): OwnerStore & { dispose(): void } {
  const image =
    "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80";
  const records = new Map<string, Property>([
    [
      "example-apartment",
      {
        id: "example-apartment",
        title: "Apartamento luminoso · Ejemplo",
        description:
          "Este es un inmueble ficticio para conocer el panel. Aquí podrás describir sus espacios, parqueos, servicios y condiciones del alquiler.",
        type: "Apartamento",
        operation: "Alquiler",
        city: "Ciudad de ejemplo",
        neighborhood: "Zona residencial",
        price: 850,
        currency: "USD",
        bedrooms: 2,
        bathrooms: 2,
        area: 95,
        status: "Disponible",
        published: true,
        photos: ["example-cover"],
      },
    ],
    [
      "example-house",
      {
        id: "example-house",
        title: "Casa con patio · Ejemplo",
        description:
          "Borrador de demostración. Puedes editar sus datos, agregar fotos y probar la publicación sin cambiar el catálogo real.",
        type: "Casa",
        operation: "Alquiler",
        city: "Ciudad de ejemplo",
        neighborhood: "",
        price: 1100,
        currency: "USD",
        bedrooms: 3,
        bathrooms: 2,
        area: 140,
        status: "Disponible",
        published: false,
        photos: [],
      },
    ],
  ]);
  const objects = new Map<string, string>();
  const clone = (p: Property): Property => ({ ...p, photos: [...p.photos] });
  return {
    async list() {
      return [...records.values()].map(clone);
    },
    async save(property) {
      if (property.published && !property.photos.length)
        throw new Error("Agrega una foto antes de publicar.");
      records.set(property.id, clone(property));
      return clone(property);
    },
    async upload(id, file) {
      const path = `${id}/${crypto.randomUUID()}.jpg`;
      objects.set(path, URL.createObjectURL(file));
      return path;
    },
    async savePhotos(id, photos) {
      const p = records.get(id);
      if (!p) throw new Error("Guarda el borrador primero.");
      if (p.published && !photos.length)
        throw new Error("No se puede dejar un anuncio publicado sin foto.");
      records.set(id, { ...p, photos: [...photos] });
    },
    async removePhotos(paths) {
      for (const path of paths) {
        const url = objects.get(path);
        if (url) URL.revokeObjectURL(url);
        objects.delete(path);
      }
    },
    async remove(property) {
      for (const path of property.photos) {
        const url = objects.get(path);
        if (url) URL.revokeObjectURL(url);
        objects.delete(path);
      }
      records.delete(property.id);
    },
    imageUrl(path) {
      return path === "example-cover" ? image : (objects.get(path) ?? "");
    },
    async readPhoto(path) {
      const source = path === "example-cover" ? image : objects.get(path);
      if (!source) throw new Error("No se encontró la foto de demostración.");
      const response = await fetch(source);
      if (!response.ok)
        throw new Error("No se pudo descargar la foto de demostración.");
      return response.blob();
    },
    async restorePhoto(path, file, digest) {
      const existing = path === "example-cover" ? image : objects.get(path);
      if (existing) {
        const response = await fetch(existing);
        if (
          response.ok &&
          (await photoDigest(new Uint8Array(await response.arrayBuffer()))) ===
            digest
        )
          return { path, created: false };
      }
      const target = existing ? `recovered/${crypto.randomUUID()}.jpg` : path;
      objects.set(target, URL.createObjectURL(file));
      return { path: target, created: true };
    },
    async restoreProperties(properties, hideOthers, expectedCatalog) {
      if (
        catalogSnapshot([...records.values()]) !==
        catalogSnapshot(expectedCatalog)
      )
        throw new Error("El catálogo cambió durante la recuperación.");
      for (const property of properties)
        records.set(property.id, clone(property));
      if (hideOthers) {
        const ids = new Set(properties.map((property) => property.id));
        for (const [id, property] of records)
          if (!ids.has(id)) records.set(id, { ...property, published: false });
      }
    },
    dispose() {
      for (const url of objects.values()) URL.revokeObjectURL(url);
      objects.clear();
    },
  };
}

// No Supabase client, auth bypass or real data access exists in this preview.
export function OwnerPreview() {
  const [store] = useState(createPreviewStore);
  useEffect(() => () => store.dispose(), [store]);
  return <OwnerWorkspace store={store} preview />;
}
