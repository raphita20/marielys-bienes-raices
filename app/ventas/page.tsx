import type { Metadata } from "next";
import { PublicCatalog } from "@/components/public-catalog";
import { DEFAULT_SHARE_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

const title = "Inmuebles en venta";
const description =
  "Casas, departamentos, terrenos, locales y oficinas en venta. Consulta precios y fotos y conversa directamente con Marielys Carvajal en Portoviejo.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/ventas` },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/ventas`,
    siteName: SITE_NAME,
    images: [DEFAULT_SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [DEFAULT_SHARE_IMAGE],
  },
};
export const dynamic = "force-dynamic";
export default function SalesPage() {
  return <PublicCatalog operation="Venta" compact />;
}
