import { Catalog } from "@/components/catalog";
import { configured, getSupabase, type Property } from "@/lib/supabase";
import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { SITE_NAME, SITE_URL, TIKTOK_URL, WHATSAPP_NUMBER } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Alquileres en Portoviejo | Marielys Carvajal" },
  description:
    "Casas y departamentos en alquiler en Portoviejo. Consulta fotos, precios y características, y recibe atención directa de Marielys Carvajal por WhatsApp.",
  alternates: { canonical: SITE_URL },
};

export const dynamic = "force-dynamic";
export default async function Home() {
  let properties: Property[] = [];
  let failed = false;
  if (configured) {
    try {
      const { data, error } = await getSupabase()
        .from("properties")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false });
      if (error) failed = true;
      else properties = data ?? [];
    } catch {
      failed = true;
    }
  }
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
      <Catalog
        properties={properties}
        configured={configured}
        failed={failed}
      />
    </>
  );
}
