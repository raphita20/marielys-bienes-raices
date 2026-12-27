"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { PROPERTY_TYPES } from "@/lib/property-types.mjs";
import { buildOwnerInquiry } from "@/lib/owner-inquiry.mjs";
import { SITE_URL } from "@/lib/site";
import { whatsapp } from "@/lib/supabase";

export function OwnerInquiry() {
  const [ready, setReady] = useState(false);
  const [type, setType] = useState("Casa");
  const [purpose, setPurpose] = useState("Venta");
  const [error, setError] = useState("");
  const [preparedLink, setPreparedLink] = useState<string | null>(null);
  useEffect(() => setReady(true), []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const data = Object.fromEntries(
        new FormData(event.currentTarget),
      ) as Record<string, string>;
      const link = whatsapp(buildOwnerInquiry(data, `${SITE_URL}/privacidad`));
      if (!link)
        throw new Error("No se pudo preparar WhatsApp. Intenta nuevamente.");
      setPreparedLink(link);
      window.open(link, "_blank", "noopener,noreferrer");
    } catch (cause) {
      setPreparedLink(null);
      setError(
        cause instanceof Error
          ? cause.message
          : "Revisa los datos del formulario.",
      );
    }
  }

  return (
    <section
      className="container section owner-inquiry"
      id="propietarios"
      aria-labelledby="inquiry-title"
    >
      <div className="inquiry-copy">
        <span className="eyebrow">TU PROPIEDAD, EN BUENAS MANOS</span>
        <h2 id="inquiry-title">
          Vende o alquila tu propiedad <em>con Marielys.</em>
        </h2>
        <p>
          Cuéntame sobre tu inmueble. Revisaremos sus características, el precio
          y cómo presentarlo para encontrar a la persona indicada.
        </p>
        <p>
          Puede ser un departamento, casa, local, oficina o terreno. Tú eliges
          si quieres venderlo o ponerlo en alquiler.
        </p>
        <p className="inquiry-note">
          Los campos marcados con * son obligatorios. No adjuntes documentos ni
          datos sensibles. Esta solicitud no publica automáticamente tu
          propiedad.
        </p>
      </div>
      <form
        className="inquiry-form"
        aria-label="Vender o alquilar con Marielys"
        method="post"
        onSubmit={submit}
        onChange={() => {
          setPreparedLink(null);
          setError("");
        }}
      >
        <div className="inquiry-fields">
          <label htmlFor="inquiry-name">
            Tu nombre *
            <input
              id="inquiry-name"
              name="name"
              required
              maxLength={100}
              autoComplete="name"
              placeholder="¿Cómo te llamas?"
            />
          </label>
          <label htmlFor="inquiry-phone">
            Teléfono / WhatsApp *
            <input
              id="inquiry-phone"
              name="phone"
              type="tel"
              required
              minLength={7}
              maxLength={30}
              autoComplete="tel"
              placeholder="Ej. +593 98 123 4567"
            />
          </label>
          <label htmlFor="inquiry-purpose">
            Quiero... *
            <select
              id="inquiry-purpose"
              name="purpose"
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
            >
              <option value="Venta">Vender mi propiedad</option>
              <option value="Alquiler">Poner mi propiedad en alquiler</option>
            </select>
          </label>
          <label htmlFor="inquiry-type">
            Tipo de propiedad *
            <select
              id="inquiry-type"
              name="type"
              value={type}
              onChange={(event) => setType(event.target.value)}
            >
              {PROPERTY_TYPES.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label htmlFor="inquiry-location" className="inquiry-wide">
            Ciudad y sector *
            <input
              id="inquiry-location"
              name="location"
              required
              maxLength={150}
              placeholder="Ej. Portoviejo, sector Centro"
            />
            <small>
              Solo ciudad y sector; no hace falta la dirección exacta.
            </small>
          </label>
          {type !== "Terreno" && (
            <label htmlFor="inquiry-bedrooms">
              Habitaciones
              <input
                id="inquiry-bedrooms"
                name="bedrooms"
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                step={1}
              />
            </label>
          )}
          <label htmlFor="inquiry-price">
            Precio estimado (USD){purpose === "Alquiler" ? " / mes" : ""}
            <input
              id="inquiry-price"
              name="price"
              type="number"
              inputMode="decimal"
              min={1}
              max={999999999}
              step="0.01"
            />
          </label>
          <label htmlFor="inquiry-land">
            Terreno (m²)
            <input
              id="inquiry-land"
              name="landArea"
              type="number"
              inputMode="decimal"
              min={0}
              max={1000000}
              step="0.01"
            />
          </label>
          {type !== "Terreno" && (
            <label htmlFor="inquiry-built">
              Construcción (m²)
              <input
                id="inquiry-built"
                name="builtArea"
                type="number"
                inputMode="decimal"
                min={0}
                max={1000000}
                step="0.01"
              />
            </label>
          )}
          <label htmlFor="inquiry-features" className="inquiry-wide">
            Características
            <textarea
              id="inquiry-features"
              name="features"
              rows={4}
              maxLength={1200}
              placeholder="Cuéntame lo más importante: acceso, servicios, parqueos, estado del inmueble..."
            />
          </label>
        </div>
        <label className="inquiry-consent" htmlFor="inquiry-consent">
          <input
            id="inquiry-consent"
            type="checkbox"
            name="consent"
            value="yes"
            required
          />
          <span>
            He leído la{" "}
            <Link href="/privacidad" target="_blank" rel="noreferrer">
              política de privacidad
            </Link>{" "}
            y autorizo a Marielys Carvajal a tratar mis datos para atender esta
            solicitud.
          </span>
        </label>
        <p className="inquiry-note">
          Se abrirá WhatsApp con tu mensaje preparado. Revísalo y pulsa Enviar
          allí. Los datos del formulario no se guardan en la base de datos de
          esta web.
        </p>
        <button type="submit" className="button" disabled={!ready}>
          <MessageCircle size={19} /> Enviar por WhatsApp
        </button>
        <noscript>
          <p>
            Activa JavaScript o utiliza el enlace de WhatsApp de contacto para
            enviar tu solicitud.
          </p>
        </noscript>
        {error && (
          <p role="alert" className="inquiry-error">
            {error}
          </p>
        )}
        {preparedLink && (
          <p role="status" className="inquiry-result">
            Mensaje preparado. Aún debes enviarlo en WhatsApp. Si no se abrió,{" "}
            <a href={preparedLink} target="_blank" rel="noopener noreferrer">
              abre WhatsApp aquí
            </a>
            .
          </p>
        )}
      </form>
    </section>
  );
}
