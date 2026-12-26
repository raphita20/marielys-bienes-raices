import Link from "next/link";
export default function NotFound() {
  return (
    <main className="container section empty-state" style={{ marginTop: 80 }}>
      <span className="eyebrow">ESTE ESPACIO NO ESTÁ DISPONIBLE</span>
      <h1 style={{ fontSize: 40 }}>Busquemos otro lugar.</h1>
      <p>
        La página o el inmueble que buscas no existe o ya no está publicado.
      </p>
      <Link className="button" href="/#catalogo">
        Volver al catálogo
      </Link>
    </main>
  );
}
