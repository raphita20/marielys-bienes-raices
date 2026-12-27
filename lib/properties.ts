import { cache } from "react";
import { configured, getSupabase, type Property } from "./supabase";

export const getPublishedProperty = cache(
  async (id: string): Promise<Property | null> => {
    if (
      !configured ||
      !/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id)
    )
      return null;
    const { data, error } = await getSupabase()
      .from("properties")
      .select("*")
      .eq("id", id)
      .eq("published", true)
      .maybeSingle();
    if (error)
      throw new Error("No se pudo cargar el inmueble. Intenta nuevamente.");
    return data;
  },
);
