"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="container section empty-state" style={{ marginTop: 80 }}>
      <h1 style={{ fontSize: 40 }}>No pudimos cargar esta página.</h1>
      <p>Intenta nuevamente en unos minutos.</p>
      <button className="button" onClick={reset}>
        Reintentar
      </button>
      <Link href="/">Volver al inicio</Link>
    </main>
  );
}
