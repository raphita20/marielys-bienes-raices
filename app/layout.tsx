import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DEFAULT_SHARE_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

export const viewport: Viewport = {
  colorScheme: "only light",
  themeColor: "#faf7f4",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Marielys Carvajal | Encuentra tu próximo hogar",
    template: "%s | Marielys Carvajal",
  },
  description:
    "Encuentra tu próximo espacio con Marielys Carvajal. Venta y alquiler de inmuebles con acompañamiento personalizado.",
  openGraph: {
    type: "website",
    locale: "es_EC",
    siteName: SITE_NAME,
    title: "Encuentra tu próximo hogar | Marielys Carvajal",
    description:
      "Inmuebles en venta y alquiler con atención personalizada en Portoviejo. Conoce los espacios disponibles y conversa directamente con Marielys.",
    url: SITE_URL,
    images: [
      { url: DEFAULT_SHARE_IMAGE, width: 1200, height: 630, alt: SITE_NAME },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: "Tu próximo hogar, con atención cercana y personalizada.",
    images: [DEFAULT_SHARE_IMAGE],
  },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      style={{
        colorScheme: "only light",
        backgroundColor: "#faf7f4",
        color: "#242122",
      }}
    >
      <head>
        {/* Compatibility with older Safari versions before color-scheme. */}
        <meta name="supported-color-schemes" content="light" />
      </head>
      <body>{children}</body>
    </html>
  );
}
