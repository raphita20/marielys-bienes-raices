import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  MapPin,
  MessageCircle,
  Square,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { Gallery } from "@/components/gallery";
import {
  configured,
  getSupabase,
  money,
  whatsapp,
  type Property,
} from "@/lib/supabase";
import { cache } from "react";

export const dynamic = "force-dynamic";
const getProperty = cache(async (id: string): Promise<Property | null> => {
  if (
    !configured ||
    !/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id)
  )
    return null;
  const { data, error } = await getSupabase()
    .from("properties")
    .select("*")
    .eq("id", id)
    .eq("published", true)
    .maybeSingle();
  if (error)
    throw new Error("No se pudo cargar el inmueble. Intenta nuevamente.");
  return data;
});
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProperty((await params).id);
  return p
    ? {
        title: p.title,
        description: `${p.type} en alquiler en ${p.city}. ${p.description.slice(0, 130)}`,
      }
    : { title: "Inmueble no disponible", robots: { index: false } };
}
export default async function PropertyPage({ params }: Props) {
  const p = await getProperty((await params).id);
  if (!p) notFound();
  const contact = whatsapp(
    `Hola Marielys, me interesa el inmueble “${p.title}”, referencia ${p.id}. ¿Podrías darme más información?`,
  );
  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <Brand />
          <Link href="/#catalogo" className="text-link">
            <ArrowLeft size={16} /> Volver al catálogo
          </Link>
        </div>
      </header>
      <main className="container section">
        <span className="eyebrow">
          {p.type} EN ALQUILER · {p.status}
        </span>
        <h1 style={{ fontSize: "clamp(32px,4vw,55px)", margin: "18px 0" }}>
          {p.title}
        </h1>
        <p style={{ color: "var(--muted)", marginBottom: 25 }}>
          <MapPin size={16} /> {p.neighborhood ? `${p.neighborhood}, ` : ""}
          {p.city}
        </p>
        <Gallery photos={p.photos} title={p.title} />
        <div className="property-detail-layout">
          <article>
            <h2 style={{ fontSize: 32 }}>
              Un espacio para tu próxima historia.
            </h2>
            <div className="property-features" style={{ margin: "25px 0" }}>
              <span>
                <BedDouble size={18} />
                {p.bedrooms} habitaciones
              </span>
              <span>
                <Bath size={18} />
                {p.bathrooms} baños
              </span>
              <span>
                <Square size={18} />
                {p.area} m²
              </span>
            </div>
            <p className="description">{p.description}</p>
          </article>
          <aside className="rental-summary">
            <span className="eyebrow">ALQUILER MENSUAL</span>
            <strong className="detail-price">
              {money(p.price, p.currency)} <small>/ mes</small>
            </strong>
            <p>
              Consulta disponibilidad, requisitos y condiciones directamente con
              Marielys.
            </p>
            {contact ? (
              <a
                href={contact}
                className="button"
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={18} /> Consultar inmueble
              </a>
            ) : (
              <p>Canal de contacto pendiente de configurar.</p>
            )}
          </aside>
        </div>
      </main>
      <footer className="container footer-bottom">
        <Brand />
        <Link href="/">Volver al inicio</Link>
      </footer>
    </>
  );
}
