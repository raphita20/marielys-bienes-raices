"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, House } from "lucide-react";
import { photoUrl, type Property } from "@/lib/supabase";
import { propertyTitle } from "@/lib/catalog-utils.mjs";

export function CardGallery({ property: p }: { property: Property }) {
  const [index, setIndex] = useState(0);
  const current = index < p.photos.length ? index : 0;
  return (
    <div
      className="property-image card-gallery"
      role="group"
      aria-label={`Fotos de ${propertyTitle(p)}`}
    >
      <Link
        href={`/inmuebles/${p.id}`}
        aria-label={`Ver ${propertyTitle(p)}`}
        className="card-photo-link"
      >
        {p.photos.length ? (
          <img
            src={photoUrl(p.photos[current])}
            alt={`${propertyTitle(p)} · foto ${current + 1}`}
            loading="lazy"
          />
        ) : (
          <House size={48} />
        )}
      </Link>
      <span className={`status ${p.status !== "Disponible" ? "muted" : ""}`}>
        {p.status}
      </span>
      {p.photos.length > 0 && (
        <span
          className="card-photo-count"
          aria-live="polite"
          aria-atomic="true"
        >
          {current + 1}/{p.photos.length}
        </span>
      )}
      {p.photos.length > 1 && (
        <>
          <button
            type="button"
            className="card-photo-arrow previous"
            aria-label="Foto anterior"
            onClick={() =>
              setIndex((current - 1 + p.photos.length) % p.photos.length)
            }
          >
            <ChevronLeft size={24} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            className="card-photo-arrow next"
            aria-label="Foto siguiente"
            onClick={() => setIndex((current + 1) % p.photos.length)}
          >
            <ChevronRight size={24} strokeWidth={1.5} />
          </button>
        </>
      )}
    </div>
  );
}
