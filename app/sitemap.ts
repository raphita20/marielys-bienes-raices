import type { MetadataRoute } from "next";
import { configured, getSupabase } from "@/lib/supabase";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/ventas`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/alquileres`, changeFrequency: "daily", priority: 0.9 },
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/privacidad`, changeFrequency: "yearly", priority: 0.3 },
  ];
  if (!configured) return pages;
  const { data, error } = await getSupabase()
    .from("properties")
    .select("id")
    .eq("published", true);
  if (error) throw new Error("No se pudo actualizar el sitemap del catálogo.");
  return [
    ...pages,
    ...(data ?? []).map((p) => ({
      url: `${SITE_URL}/inmuebles/${p.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
