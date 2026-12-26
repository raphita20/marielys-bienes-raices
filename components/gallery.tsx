"use client";
import { useState } from "react";
import { photoUrl } from "@/lib/supabase";

export function Gallery({
  photos,
  title,
}: {
  photos: string[];
  title: string;
}) {
  const [index, setIndex] = useState(0);
  if (!photos.length) return null;
  return (
    <section className="detail-gallery" aria-label="Fotografías del inmueble">
      <img
        className="gallery-main"
        src={photoUrl(photos[index])}
        alt={`${title}, fotografía ${index + 1}`}
      />
      <div className="thumbnails">
        {photos.map((path, i) => (
          <button
            type="button"
            key={path}
            aria-label={`Mostrar fotografía ${i + 1}`}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            <img src={photoUrl(path)} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </section>
  );
}
