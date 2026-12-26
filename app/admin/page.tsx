import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard";

export const metadata: Metadata = {
  title: "Acceso privado",
  robots: { index: false, follow: false },
};
export default function AdminPage() {
  return <Dashboard />;
}
