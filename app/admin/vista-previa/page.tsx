import type { Metadata } from "next";
import { OwnerPreview } from "@/components/owner-preview";

export const metadata: Metadata = {
  title: "Demostración del panel privado",
  robots: { index: false, follow: false },
};
export default function PreviewPage() {
  return <OwnerPreview />;
}
