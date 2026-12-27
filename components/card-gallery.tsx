"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, House } from "lucide-react";
import { photoUrl, type Property } from "@/lib/supabase";
import { propertyTitle } from "@/lib/catalog-utils.mjs";

export function CardGallery({ property: p }: { property: Property }) {
  const [index, setIndex] = useState(0);
  const [pending, setPending] = useState<number | null>(null);
  const [interacted, setInteracted] = useState(false);
  const [error, setError] = useState("");
  const requested = useRef<number | null>(null);
  const current = index < p.photos.length ? index : 0;
  const busy = pending !== null;

  function fail(target: number) {
    if (requested.current !== target) return;
    requested.current = null;
    setPending(null);
    setError("No se pudo cargar la foto. Intenta otra vez con las flechas.");
  }

  function move(direction: number) {
    if (requested.current !== null || p.photos.length < 2) return;
    const target = (current + direction + p.photos.length) % p.photos.length;
    requested.current = target;
    setError("");
    setInteracted(true);
    setPending(target);
  }

  async function ready(image: HTMLImageElement, target: number) {
    try {
      // Decode the actual pending DOM image, then promote that same keyed node.
      // This avoids retaining the old bitmap when a lazy image's src changes.
      if (image.decode) await image.decode();
      if (!image.naturalWidth) throw new Error("Empty image");
      if (requested.current !== target || !image.isConnected) return;
      requested.current = null;
      setIndex(target);
      setPending(null);
    } catch {
      if (image.isConnected) fail(target);
    }
  }

  useEffect(() => {
    if (pending === null) return;
    const timer = window.setTimeout(() => fail(pending), 15000);
    return () => window.clearTimeout(timer);
  }, [pending]);

  useEffect(
    () => () => {
      requested.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!interacted || busy || p.photos.length < 2) return;
    // Only fetch neighbours after interaction, not every gallery on page load.
    const paths = new Set([
      p.photos[(current + 1) % p.photos.length],
      p.photos[(current - 1 + p.photos.length) % p.photos.length],
    ]);
    for (const path of paths) {
      const image = new window.Image();
      image.src = photoUrl(path);
    }
  }, [interacted, busy, current, p.photos]);

  return (
    <div
      className="property-image card-gallery"
      role="group"
      aria-label={`Fotos de ${propertyTitle(p)}`}
      aria-busy={busy}
    >
      <Link
        href={`/inmuebles/${p.id}`}
        aria-label={`Ver ${propertyTitle(p)}`}
        className="card-photo-link"
      >
        {p.photos.length ? (
          [current, ...(pending !== null ? [pending] : [])].map((position) => {
            const waiting = position === pending;
            return (
              <img
                key={p.photos[position]}
                className={
                  waiting ? "card-photo-pending" : "card-photo-current"
                }
                src={photoUrl(p.photos[position])}
                alt={
                  waiting ? "" : `${propertyTitle(p)} · foto ${position + 1}`
                }
                aria-hidden={waiting || undefined}
                loading={interacted ? "eager" : "lazy"}
                onLoad={
                  waiting
                    ? (event) => void ready(event.currentTarget, position)
                    : undefined
                }
                onError={waiting ? () => fail(position) : undefined}
              />
            );
          })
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
            disabled={busy}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={24} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            className="card-photo-arrow next"
            aria-label="Foto siguiente"
            disabled={busy}
            onClick={() => move(1)}
          >
            <ChevronRight size={24} strokeWidth={1.5} />
          </button>
        </>
      )}
      {busy && (
        <span className="card-photo-feedback" role="status">
          Cargando foto…
        </span>
      )}
      {error && (
        <span className="card-photo-feedback" role="status">
          {error}
        </span>
      )}
    </div>
  );
}
