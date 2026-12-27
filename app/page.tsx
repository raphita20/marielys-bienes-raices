import { PublicCatalog } from "@/components/public-catalog";
import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { SITE_NAME, SITE_URL, TIKTOK_URL, WHATSAPP_NUMBER } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Marielys Carvajal | Bienes & Raíces" },
  description:
    "Venta y alquiler de departamentos, casas, locales, oficinas y terrenos en Portoviejo. Atención directa de Marielys Carvajal por WhatsApp.",
  alternates: { canonical: SITE_URL },
};

export const dynamic = "force-dynamic";
export default async function Home() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "RealEstateAgent",
          name: SITE_NAME,
          url: SITE_URL,
          image: `${SITE_URL}/images/marielys-carvajal.webp`,
          telephone: `+${WHATSAPP_NUMBER}`,
          areaServed: { "@type": "City", name: "Portoviejo" },
          sameAs: [TIKTOK_URL],
        }}
      />
      <PublicCatalog />
    </>
  );
}
