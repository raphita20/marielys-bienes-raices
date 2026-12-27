import { Catalog } from "./catalog";
import { configured, getSupabase, type Property } from "@/lib/supabase";

export async function PublicCatalog({
  operation = "Alquiler",
  compact = false,
}: {
  operation?: Property["operation"];
  compact?: boolean;
}) {
  let properties: Property[] = [];
  let failed = false;
  if (configured) {
    try {
      const { data, error } = await getSupabase()
        .from("properties")
        .select("*")
        .eq("published", true)
        .eq("operation", operation)
        .order("created_at", { ascending: false });
      if (error) failed = true;
      else properties = data ?? [];
    } catch {
      failed = true;
    }
  }
  return (
    <Catalog
      key={operation}
      properties={properties}
      configured={configured}
      failed={failed}
      operation={operation}
      compact={compact}
    />
  );
}
