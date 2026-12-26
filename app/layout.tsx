import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  colorScheme: "only light",
  themeColor: "#faf7f4",
};

export const metadata: Metadata = {
  title: {
    default: "Marielys Carvajal | Encuentra tu próximo hogar",
    template: "%s | Marielys Carvajal",
  },
  description:
    "Encuentra tu próximo espacio con Marielys Carvajal. Inmuebles en alquiler y acompañamiento personalizado.",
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
