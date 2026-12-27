import type { Metadata } from "next";
import { PublicCatalog } from "@/components/public-catalog";
import { DEFAULT_SHARE_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

const title = "Inmuebles en alquiler";
const description =
  "Departamentos, casas, locales, oficinas y terrenos en alquiler. Consulta precios mensuales, fotos y condiciones con Marielys Carvajal en Portoviejo.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/alquileres` },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/alquileres`,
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
export default function RentalsPage() {
  return <PublicCatalog operation="Alquiler" compact />;
}
