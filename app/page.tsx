import { Catalog } from "@/components/catalog";
import { configured, getSupabase, type Property } from "@/lib/supabase";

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
    <Catalog properties={properties} configured={configured} failed={failed} />
  );
}
