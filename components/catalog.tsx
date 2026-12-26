"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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

const decorativeHouse =
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=85";
export function Catalog({
  properties,
  configured,
  failed,
}: {
  properties: Property[];
  configured: boolean;
  failed: boolean;
}) {
  const [menu, setMenu] = useState(false);
  const [city, setCity] = useState("");
  const [type, setType] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("USD");
  const contact = whatsapp(
    "Hola Marielys, me gustaría recibir información sobre tus inmuebles en alquiler.",
  );
  const cities = [...new Set(properties.map((p) => p.city))].sort();
  const filtered = useMemo(
    () =>
      properties.filter(
        (p) =>
          (!city || p.city === city) &&
          (!type || p.type === type) &&
          (!budget || (p.currency === currency && p.price <= Number(budget))),
      ),
    [properties, city, type, budget, currency],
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
            <a href="#catalogo" onClick={() => setMenu(false)}>
              Inmuebles
            </a>
            <a href="#nosotros" onClick={() => setMenu(false)}>
              Sobre Marielys
            </a>
            <a href="#proceso" onClick={() => setMenu(false)}>
              Cómo funciona
            </a>
            {contactLink("Conversemos", "button button-small")}
          </nav>
        </div>
      </header>
      <main>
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
              Hay un lugar que se siente como tú. Te ayudo a encontrarlo con la
              tranquilidad y el acompañamiento que mereces.
            </p>
            <a href="#catalogo" className="button">
              Explorar inmuebles <ArrowUpRight size={19} />
            </a>
            <div className="hero-note">
              <span className="round-icon">
                <House size={19} />
              </span>
              <span>
                Más que un alquiler.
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
              <div className="select-wrap">
                <select value={city} onChange={(e) => setCity(e.target.value)}>
                  <option value="">Todas las ubicaciones</option>
                  {cities.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </div>
            </label>
            <label>
              <span>
                <House size={16} /> Tipo de inmueble
              </span>
              <div className="select-wrap">
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">Todos los tipos</option>
                  {["Apartamento", "Casa", "Local", "Oficina"].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </div>
            </label>
            <label>
              <span>Presupuesto mensual</span>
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
            <House size={19} /> Inmuebles de una sola propietaria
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
          <div className="catalog-toolbar">
            <div className="chips">
              {["", "Apartamento", "Casa", "Local", "Oficina"].map((t) => (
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
            <span aria-live="polite">{filtered.length} inmuebles</span>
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
                  Estamos preparando nuestro catálogo de alquileres. Pronto
                  podrás descubrir aquí todos los inmuebles.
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
                    : "Estamos preparando nuevos espacios."}
                </h3>
                <p>
                  {properties.length
                    ? "Prueba otra ubicación, tipo o presupuesto."
                    : "Vuelve pronto para conocer los alquileres disponibles."}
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
                          alt={p.title}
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
                        {p.city}
                      </span>
                      <h3>{p.title}</h3>
                      <div className="property-features">
                        <span>
                          <BedDouble size={16} />
                          {p.bedrooms}
                        </span>
                        <span>
                          <Bath size={16} />
                          {p.bathrooms}
                        </span>
                        <span>
                          <Square size={15} />
                          {p.area} m²
                        </span>
                      </div>
                      <div className="property-price">
                        <strong>
                          {money(p.price, p.currency)} <small>/ mes</small>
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
        <section className="about-section" id="nosotros">
          <div className="container about-grid">
            <div
              className="about-art"
              aria-label="Monograma de Marielys Carvajal"
            >
              <div className="art-frame">
                <span className="eyebrow">
                  UN TRATO CERCANO. UN NUEVO COMIENZO.
                </span>
                <span className="art-monogram">
                  M<span />C
                </span>
                <span className="art-signature">Marielys Carvajal</span>
                <span className="eyebrow">BIENES & RAÍCES</span>
              </div>
              <span className="art-caption">
                Tu tranquilidad, siempre primero.
              </span>
            </div>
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
          <Link href="/admin">Acceso privado</Link>
        </div>
      </footer>
    </>
  );
}
