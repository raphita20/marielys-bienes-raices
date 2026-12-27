import { createClient } from "@supabase/supabase-js";
import { WHATSAPP_NUMBER } from "./site";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const SUPABASE_PROJECT_URL = url || "";
export const configured = Boolean(url && key);
let browserClient: ReturnType<typeof createClient> | undefined;
export function getSupabase() {
  if (!url || !key) throw new Error("Falta configurar Supabase.");
  if (typeof window !== "undefined") {
    browserClient ??= createClient(url, key);
    return browserClient;
  }
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
export type Property = {
  id: string;
  title: string;
  description: string;
  city: string;
  neighborhood: string;
  type:
    "Departamento" | "Casa" | "Local" | "Oficina" | "Terreno" | "Apartamento";
  operation: "Alquiler" | "Venta";
  price: number;
  currency: "USD" | "DOP";
  bedrooms: number;
  bathrooms: number;
  area: number;
  status: "Disponible" | "Reservado" | "Alquilado" | "Vendido";
  published: boolean;
  photos: string[];
  created_at?: string;
};
export function photoUrl(path: string) {
  return `${url}/storage/v1/object/public/property-photos/${path}`;
}
export function money(value: number, currency: string) {
  return new Intl.NumberFormat("es", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}
export function whatsapp(message: string) {
  const number = (
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || WHATSAPP_NUMBER
  ).replace(/\D/g, "");
  return number && /^\d{8,15}$/.test(number)
    ? `https://wa.me/${number}?text=${encodeURIComponent(message)}`
    : null;
}
