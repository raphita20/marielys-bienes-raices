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
import { ShareProperty } from "@/components/share-property";
import { JsonLd } from "@/components/json-ld";
import { money, whatsapp, photoUrl } from "@/lib/supabase";
import { getPublishedProperty } from "@/lib/properties";
import { countLabel, formatCity, propertyTitle } from "@/lib/catalog-utils.mjs";
import { SITE_NAME, SITE_URL, TIKTOK_URL } from "@/lib/site";
import { propertyTypeLabel } from "@/lib/property-types.mjs";
import {
  propertyOperation,
  operationPhrase,
  priceSuffix,
} from "@/lib/property-operations.mjs";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublishedProperty((await params).id);
  if (!p) return { title: "Inmueble no disponible", robots: { index: false } };
  const title = propertyTitle(p);
  const description = `${propertyTypeLabel(p.type)} ${operationPhrase(p)}. ${money(p.price, p.currency)}${propertyOperation(p) === "Alquiler" ? " al mes" : ""}. ${p.type === "Terreno" ? "" : `${countLabel(p.bedrooms, "habitación", "habitaciones")}, ${countLabel(p.bathrooms, "baño", "baños")}, `}${p.area} m². ${p.description.replace(/\s+/g, " ").slice(0, 95)}`;
  const url = `${SITE_URL}/inmuebles/${p.id}`;
  const image = {
    url: `${url}/opengraph-image`,
    width: 1200,
    height: 630,
    alt: title,
  };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "es_EC",
      siteName: SITE_NAME,
      title,
      description,
      url,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
export default async function PropertyPage({ params }: Props) {
  const p = await getPublishedProperty((await params).id);
  if (!p) notFound();
  const title = propertyTitle(p);
  const url = `${SITE_URL}/inmuebles/${p.id}`;
  const contact = whatsapp(
    `Hola Marielys, me interesa el inmueble ${operationPhrase(p)} “${title}”. ${url} ¿Podrías darme más información?`,
  );
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "RealEstateListing",
          name: title,
          description: p.description,
          url,
          image: p.photos.map(photoUrl),
          datePosted: p.created_at,
          offers: {
            "@type": "Offer",
            price: p.price,
            priceCurrency: p.currency,
            availability:
              p.status === "Disponible"
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
            url,
            businessFunction:
              propertyOperation(p) === "Venta"
                ? "http://purl.org/goodrelations/v1#Sell"
                : "http://purl.org/goodrelations/v1#LeaseOut",
            priceSpecification: {
              "@type":
                propertyOperation(p) === "Venta"
                  ? "PriceSpecification"
                  : "UnitPriceSpecification",
              price: p.price,
              priceCurrency: p.currency,
              ...(propertyOperation(p) === "Alquiler"
                ? { unitText: "MONTH" }
                : {}),
            },
          },
        }}
      />
      <header className="header public-page-header">
        <div className="container header-inner">
          <Brand />
          <Link
            href={
              propertyOperation(p) === "Venta"
                ? "/ventas#catalogo"
                : "/alquileres#catalogo"
            }
            className="text-link"
          >
            <ArrowLeft size={16} /> Volver al catálogo
          </Link>
        </div>
      </header>
      <main className="container section">
        <span className="eyebrow">
          {propertyTypeLabel(p.type)}{" "}
          {operationPhrase(p).toLocaleUpperCase("es")} · {p.status}
        </span>
        <h1 style={{ fontSize: "clamp(32px,4vw,55px)", margin: "18px 0" }}>
          {title}
        </h1>
        <p style={{ color: "var(--muted)", marginBottom: 25 }}>
          <MapPin size={16} /> {p.neighborhood ? `${p.neighborhood}, ` : ""}
          {formatCity(p.city)}
        </p>
        <Gallery photos={p.photos} title={title} />
        <div className="property-detail-layout">
          <article>
            <h2 style={{ fontSize: 32 }}>
              Un espacio para tu próxima historia.
            </h2>
            <div className="property-features" style={{ margin: "25px 0" }}>
              {p.type !== "Terreno" && (
                <>
                  <span>
                    <BedDouble size={18} />
                    {countLabel(p.bedrooms, "habitación", "habitaciones")}
                  </span>
                  <span>
                    <Bath size={18} />
                    {countLabel(p.bathrooms, "baño", "baños")}
                  </span>
                </>
              )}
              <span>
                <Square size={18} />
                {p.area} m²
              </span>
            </div>
            <p className="description">{p.description}</p>
          </article>
          <aside className="rental-summary">
            <span className="eyebrow">
              {propertyOperation(p) === "Venta"
                ? "PRECIO DE VENTA"
                : "ALQUILER MENSUAL"}
            </span>
            <strong className="detail-price">
              {money(p.price, p.currency)} <small>{priceSuffix(p)}</small>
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
            <ShareProperty title={title} url={url} />
          </aside>
        </div>
      </main>
      <footer className="container footer-bottom">
        <Brand />
        <div className="footer-legal">
          <Link href="/privacidad">Privacidad</Link>
          <a href={TIKTOK_URL} target="_blank" rel="noreferrer">
            TikTok
          </a>
          <Link href="/">Volver al inicio</Link>
        </div>
      </footer>
    </>
  );
}
