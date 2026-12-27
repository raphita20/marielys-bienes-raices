"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUpRight,
  Bath,
  BedDouble,
  Check,
  ChevronDown,
  House,
  MapPin,
  Menu,
  MessageCircle,
  MoveUpRight,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { Brand } from "./brand";
import { money, photoUrl, whatsapp, type Property } from "@/lib/supabase";
import {
  countLabel,
  formatCity,
  locationMatches,
  propertyTitle,
  uniqueCities,
} from "@/lib/catalog-utils.mjs";
import { CONTACT_PHONE, TIKTOK_URL } from "@/lib/site";
import { PROPERTY_TYPES, propertyTypeLabel } from "@/lib/property-types.mjs";
import {
  operationPhrase,
  priceSuffix,
  propertyOperation,
} from "@/lib/property-operations.mjs";
import { OwnerInquiry } from "./owner-inquiry";

const decorativeHouse =
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=85";
export function Catalog({
  properties,
  configured,
  failed,
  operation = "Alquiler",
  compact = false,
}: {
  properties: Property[];
  configured: boolean;
  failed: boolean;
  operation?: Property["operation"];
  compact?: boolean;
}) {
  const [menu, setMenu] = useState(false);
  const [city, setCity] = useState("");
  const [type, setType] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("USD");
  const contact = whatsapp(
    "Hola Marielys, me gustaría recibir información sobre tus inmuebles en venta o alquiler.",
  );
  const cities = uniqueCities(properties.map((p) => p.city));
  const filtered = useMemo(
    () =>
      properties.filter(
        (p) =>
          propertyOperation(p) === operation &&
          locationMatches(city, p.city, p.neighborhood) &&
          (!type || propertyTypeLabel(p.type) === type) &&
          (!budget || (p.currency === currency && p.price <= Number(budget))),
      ),
    [properties, operation, city, type, budget, currency],
  );
  function contactLink(label: string, className = "button") {
    return contact ? (
      <a href={contact} target="_blank" rel="noreferrer" className={className}>
        {label}
        <ArrowUpRight size={17} />
      </a>
    ) : (
      <a href="#contacto" className={className}>
        {label}
        <ArrowUpRight size={17} />
      </a>
    );
  }
  return (
    <>
      <a className="skip-link" href="#catalogo">
        Saltar al catálogo
      </a>
      <header className="header">
        <div className="container header-inner">
          <Brand />
          <button
            className="menu-toggle icon-button"
            aria-label={menu ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <nav className={menu ? "nav open" : "nav"} aria-label="Principal">
            <Link href="/ventas" onClick={() => setMenu(false)}>
              Ventas
            </Link>
            <Link href="/alquileres" onClick={() => setMenu(false)}>
              Alquileres
            </Link>
            <a href="#nosotros" onClick={() => setMenu(false)}>
              Sobre Marielys
            </a>
            <a href="#propietarios" onClick={() => setMenu(false)}>
              Publica tu propiedad
            </a>
            {contactLink("Conversemos", "button button-small")}
          </nav>
        </div>
      </header>
      <main>
        {compact ? (
          <section className="container catalog-intro">
            <span className="eyebrow">ENCUENTRA TU PRÓXIMO ESPACIO</span>
            <h1>Inmuebles {operationPhrase({ operation })}</h1>
            <p>
              {operation === "Venta"
                ? "Un nuevo hogar o tu próxima inversión. Explora propiedades en venta con atención directa de Marielys."
                : "Un espacio que se adapte a ti. Explora alquileres y consulta sus condiciones directamente con Marielys."}
            </p>
          </section>
        ) : (
          <section className="hero container">
            <div className="hero-copy">
              <span className="eyebrow">
                <span className="gold-line" /> ESPACIOS PARA COMENZAR DE NUEVO
              </span>
              <h1>
                Tu próximo hogar.
                <br />
                <em>Tu nueva historia.</em>
              </h1>
              <p>
                Hay un lugar que se siente como tú. Te ayudo a encontrarlo con
                la tranquilidad y el acompañamiento que mereces.
              </p>
              <a href="#catalogo" className="button">
                Explorar inmuebles <ArrowUpRight size={19} />
              </a>
              <div className="hero-note">
                <span className="round-icon">
                  <House size={19} />
                </span>
                <span>
                  Compra, vende o alquila.
                  <br />
                  <strong>Un espacio para vivir a tu manera.</strong>
                </span>
              </div>
            </div>
            <div className="hero-visual">
              <img
                src={decorativeHouse}
                alt="Sala luminosa de inspiración con tonos neutros"
                fetchPriority="high"
              />
              <span className="image-caption">
                Imagen de inspiración · no corresponde a un anuncio
              </span>
              <div className="hero-label">
                <span className="round-icon">
                  <Sparkles size={22} />
                </span>
                <div>
                  Un lugar para ti.<small>El comienzo de algo bonito.</small>
                </div>
              </div>
              <span className="vertical-note">
                MARIELYS CARVAJAL · BIENES & RAÍCES
              </span>
            </div>
          </section>
        )}
        <section
          className="search-section container"
          aria-label="Buscador de inmuebles"
        >
          <form
            className="search-panel"
            onSubmit={(e) => {
              e.preventDefault();
              document
                .getElementById("catalogo")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <label>
              <span>
                <MapPin size={16} /> Ubicación
              </span>
              <input
                type="search"
                list="catalog-cities"
                aria-label="Buscar por ciudad o sector"
                placeholder="Ciudad o sector"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                autoComplete="off"
              />
              <datalist id="catalog-cities">
                {cities.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label>
              <span>
                <House size={16} /> Tipo de inmueble
              </span>
              <div className="select-wrap">
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">Todos los tipos</option>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </div>
            </label>
            <label>
              <span>
                {operation === "Venta"
                  ? "Presupuesto de compra"
                  : "Presupuesto mensual"}
              </span>
              <div className="budget-row">
                <select
                  aria-label="Moneda del presupuesto"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <option>USD</option>
                  <option>DOP</option>
                </select>
                <input
                  type="number"
                  min="0"
                  placeholder="Sin límite"
                  aria-label="Precio máximo"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                />
              </div>
            </label>
            <button className="button" type="submit">
              <Search size={18} /> Buscar
            </button>
          </form>
        </section>
        <div className="trust-strip container">
          <span>
            <ShieldCheck size={19} /> Atención directa y personalizada
          </span>
          <span>
            <House size={19} /> Catálogo gestionado por Marielys
          </span>
          <span>
            <MessageCircle size={19} /> Contigo en cada paso
          </span>
        </div>
        <section className="catalog-section container section" id="catalogo">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ENCUENTRA TU LUGAR</span>
              <h2>
                Espacios que se sienten <em>como hogar.</em>
              </h2>
            </div>
            <a href="#busqueda-resultados" className="text-link">
              Ver inmuebles <ArrowDown size={16} />
            </a>
          </div>
          <nav className="operation-tabs" aria-label="Ventas y alquileres">
            <Link
              className={operation === "Venta" ? "active" : ""}
              aria-current={operation === "Venta" ? "page" : undefined}
              href="/ventas#catalogo"
            >
              Ventas
            </Link>
            <Link
              className={operation === "Alquiler" ? "active" : ""}
              aria-current={operation === "Alquiler" ? "page" : undefined}
              href="/alquileres#catalogo"
            >
              Alquileres
            </Link>
          </nav>
          <div className="catalog-toolbar">
            <div className="chips">
              {["", ...PROPERTY_TYPES].map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={type === t ? "chip active" : "chip"}
                  aria-pressed={type === t}
                >
                  {t || "Todos"}
                </button>
              ))}
            </div>
            <span aria-live="polite">
              {countLabel(filtered.length, "inmueble", "inmuebles")}
            </span>
          </div>
          <div id="busqueda-resultados">
            {failed ? (
              <div className="empty-state" role="status">
                <h3>No pudimos cargar el catálogo.</h3>
                <p>Intenta nuevamente en unos minutos.</p>
              </div>
            ) : !configured ? (
              <div className="empty-state">
                <span className="round-icon">
                  <House />
                </span>
                <h3>Tu próximo espacio está por llegar.</h3>
                <p>
                  Estamos preparando nuestro catálogo. Pronto podrás descubrir
                  aquí todos los inmuebles.
                </p>
                <span className="setup-note">
                  Vista inicial · pendiente de conectar Supabase
                </span>
              </div>
            ) : !filtered.length ? (
              <div className="empty-state">
                <House />
                <h3>
                  {properties.length
                    ? "No hay inmuebles con estos filtros."
                    : operation === "Venta"
                      ? "Pronto encontrarás inmuebles en venta."
                      : "Estamos preparando nuevos espacios."}
                </h3>
                <p>
                  {properties.length
                    ? "Prueba otra ubicación, tipo o presupuesto."
                    : "Puedes consultar a Marielys o volver pronto para ver nuevas publicaciones."}
                </p>
                {properties.length > 0 && (
                  <button
                    className="button button-light"
                    onClick={() => {
                      setCity("");
                      setType("");
                      setBudget("");
                    }}
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>
            ) : (
              <div className="property-grid">
                {filtered.map((p) => (
                  <Link
                    className="property-card"
                    key={p.id}
                    href={`/inmuebles/${p.id}`}
                  >
                    <div className="property-image">
                      {p.photos[0] ? (
                        <img
                          src={photoUrl(p.photos[0])}
                          alt={propertyTitle(p)}
                          loading="lazy"
                        />
                      ) : (
                        <House size={48} />
                      )}
                      <span
                        className={`status ${p.status !== "Disponible" ? "muted" : ""}`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <div className="property-body">
                      <span className="property-location">
                        <MapPin size={13} />
                        {p.neighborhood ? `${p.neighborhood}, ` : ""}
                        {formatCity(p.city)}
                      </span>
                      <h3>{propertyTitle(p)}</h3>
                      <span className="property-operation">
                        {operationPhrase(p)}
                      </span>
                      <div className="property-features">
                        {p.type !== "Terreno" && (
                          <>
                            <span>
                              <BedDouble size={16} />
                              {countLabel(
                                p.bedrooms,
                                "habitación",
                                "habitaciones",
                              )}
                            </span>
                            <span>
                              <Bath size={16} />
                              {countLabel(p.bathrooms, "baño", "baños")}
                            </span>
                          </>
                        )}
                        <span>
                          <Square size={15} />
                          {p.area} m²
                        </span>
                      </div>
                      <div className="property-price">
                        <strong>
                          {money(p.price, p.currency)}{" "}
                          <small>{priceSuffix(p)}</small>
                        </strong>
                        <ArrowUpRight size={20} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
        <OwnerInquiry />
        <section className="about-section" id="nosotros">
          <div className="container about-grid">
            <figure className="about-portrait">
              <div className="portrait-frame">
                <Image
                  src="/images/marielys-carvajal.webp"
                  alt="Marielys Carvajal, agente inmobiliaria"
                  width={1200}
                  height={1200}
                  sizes="(max-width: 760px) calc(100vw - 36px), (max-width: 1150px) 45vw, 540px"
                />
              </div>
              <figcaption>
                <strong>Marielys Carvajal</strong>
                <span>Tu tranquilidad, siempre primero.</span>
              </figcaption>
            </figure>
            <div className="about-copy">
              <span className="eyebrow">MUCHO GUSTO, SOY MARIELYS</span>
              <h2>
                Encontrar un hogar
                <br />
                también es cuestión
                <br />
                de <em>confianza.</em>
              </h2>
              <p>
                Soy Marielys Carvajal. Quiero ayudarte a encontrar un espacio
                que se adapte a ti, con información clara, atención directa y
                tiempo para resolver tus dudas.
              </p>
              <p>
                Desde la primera consulta hasta la visita, tendrás un contacto
                cercano para dar tu próximo paso con tranquilidad.
              </p>
              <ul className="check-list">
                <li>
                  <Check size={17} /> Comunicación clara y sin intermediarios
                </li>
                <li>
                  <Check size={17} /> Visitas coordinadas contigo
                </li>
                <li>
                  <Check size={17} /> Acompañamiento personalizado
                </li>
              </ul>
              {contactLink("Hablemos de tu próximo hogar", "text-link")}
            </div>
          </div>
        </section>
        <section className="container section" id="proceso">
          <div className="center-heading">
            <span className="eyebrow">SENCILLO, CERCANO Y A TU RITMO</span>
            <h2>
              Tu nuevo comienzo, <em>paso a paso.</em>
            </h2>
          </div>
          <div className="steps">
            {[
              {
                n: "01",
                title: "Encuentra tu espacio",
                text: "Explora los inmuebles y descubre cuál se adapta a tu estilo de vida.",
              },
              {
                n: "02",
                title: "Conversemos",
                text: "Consulta disponibilidad, condiciones y todos los detalles que necesitas.",
              },
              {
                n: "03",
                title: "Conócelo en persona",
                text: "Coordinamos una visita para que puedas imaginar tu nueva vida allí.",
              },
            ].map((step) => (
              <article key={step.n}>
                <span className="step-number">{step.n}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="contact-section container" id="contacto">
          <div>
            <span className="eyebrow">AQUÍ COMIENZA TU PRÓXIMA HISTORIA</span>
            <h2>
              ¿Buscamos tu próximo <em>hogar?</em>
            </h2>
            <p>Cuéntame qué necesitas. Me encantará ayudarte.</p>
          </div>
          {contact ? (
            <a
              className="button"
              href={contact}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={19} /> Escríbeme por WhatsApp{" "}
              <MoveUpRight size={18} />
            </a>
          ) : (
            <p className="contact-pending">
              El canal de contacto estará disponible próximamente.
            </p>
          )}
        </section>
        <section
          className="contact-details container"
          aria-label="Datos de contacto de Marielys"
        >
          <a href={contact ?? "#contacto"} target="_blank" rel="noreferrer">
            <MessageCircle size={22} />
            <span>
              <strong>WhatsApp</strong>
              {CONTACT_PHONE}
            </span>
            <ArrowUpRight size={18} />
          </a>
          <a href={TIKTOK_URL} target="_blank" rel="noreferrer">
            <span className="social-label" aria-hidden="true">
              TikTok
            </span>
            <span>
              <strong>Sigue a Marielys</strong>@bienesraicesmarielys
            </span>
            <ArrowUpRight size={18} />
          </a>
        </section>
      </main>
      <footer className="footer container">
        <div className="footer-main">
          <Brand />
          <p>
            Espacios para vivir.
            <br />
            Confianza para elegir.
          </p>
          <a href="#catalogo">
            Explorar inmuebles <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Marielys Carvajal · Bienes y Raíces
          </span>
          <div className="footer-legal">
            <Link href="/privacidad">Aviso de privacidad</Link>
            <Link href="/admin">Acceso privado</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
