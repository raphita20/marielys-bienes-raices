import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { getPublishedProperty } from "@/lib/properties";
import { countLabel, formatCity, propertyTitle } from "@/lib/catalog-utils.mjs";
import { money, photoUrl } from "@/lib/supabase";
import { propertyTypeLabel } from "@/lib/property-types.mjs";
import { operationPhrase, priceSuffix } from "@/lib/property-operations.mjs";

export const dynamic = "force-dynamic";
export const alt = "Inmueble · Marielys Carvajal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function PropertyShareImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const p = await getPublishedProperty((await params).id);
  if (!p) notFound();
  let image: string | undefined;
  if (p.photos[0]) {
    try {
      const response = await fetch(photoUrl(p.photos[0]), {
        signal: AbortSignal.timeout(8000),
      });
      const type = response.headers.get("content-type")?.split(";")[0];
      if (
        response.ok &&
        type &&
        ["image/jpeg", "image/png", "image/webp"].includes(type)
      ) {
        const data = await response.arrayBuffer();
        if (data.byteLength <= 5 * 1024 * 1024)
          image = `data:${type};base64,${Buffer.from(data).toString("base64")}`;
      }
    } catch {
      /* A branded card remains available when the photo is temporarily unavailable. */
    }
  }
  const title = propertyTitle(p);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#faf7f4",
        color: "#242122",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          width: 540,
          height: 630,
          background: "#f2dfdc",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {image ? (
          <img
            src={image}
            alt=""
            width={540}
            height={630}
            style={{ objectFit: "cover" }}
          />
        ) : (
          <div
            style={{
              display: "flex",
              fontSize: 120,
              fontWeight: 700,
              color: "#7e3547",
            }}
          >
            M│C
          </div>
        )}
      </div>
      <div
        style={{
          display: "flex",
          width: 660,
          padding: "42px 40px",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 22,
            fontWeight: 700,
            color: "#7e3547",
          }}
        >
          MARIELYS CARVAJAL · BIENES Y RAÍCES
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: 22, color: "#494144" }}>
            {propertyTypeLabel(p.type)} {operationPhrase(p)} ·{" "}
            {formatCity(p.city)}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: title.length > 75 ? 36 : 43,
              fontWeight: 700,
              lineHeight: 1.18,
            }}
          >
            {title.slice(0, 125)}
          </div>
          <div style={{ display: "flex", fontSize: 27, color: "#494144" }}>
            {p.type === "Terreno"
              ? `${p.area} m² de terreno`
              : `${countLabel(p.bedrooms, "habitación", "habitaciones")} · ${countLabel(p.bathrooms, "baño", "baños")} · ${p.area} m²`}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div
            style={{
              display: "flex",
              fontSize: 52,
              fontWeight: 700,
              color: "#7e3547",
            }}
          >
            {money(p.price, p.currency)} {priceSuffix(p)}
          </div>
          <div style={{ display: "flex", fontSize: 21, color: "#494144" }}>
            Fotos, detalles y contacto directo con Marielys
          </div>
        </div>
      </div>
    </div>,
    {
      ...size,
      headers: {
        "Cache-Control":
          "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
      },
    },
  );
}
