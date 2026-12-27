"use client";
import { useState } from "react";
import { Share2 } from "lucide-react";

export function ShareProperty({ title, url }: { title: string; url: string }) {
  const [message, setMessage] = useState("");
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setMessage("Enlace copiado. Ya puedes compartirlo.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        setMessage(
          "No pudimos compartirlo. Puedes copiar la dirección desde el navegador.",
        );
    }
  }
  return (
    <div className="share-property">
      <button type="button" className="button button-light" onClick={share}>
        <Share2 size={18} /> Compartir inmueble
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
