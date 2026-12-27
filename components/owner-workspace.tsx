"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bath,
  BedDouble,
  ChevronDown,
  EyeOff,
  House,
  LayoutGrid,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Square,
  Trash2,
} from "lucide-react";
import { Brand } from "./brand";
import { PropertyEditor } from "./property-editor";
import { money, type Property } from "@/lib/supabase";
import type { OwnerStore } from "@/lib/owner-store";
import { countLabel } from "@/lib/catalog-utils.mjs";
import { propertyOperation, priceSuffix } from "@/lib/property-operations.mjs";
import { OwnerBackup } from "./owner-backup";
import { ReviewsWall } from "./reviews-wall";

export const emptyProperty = (): Property => ({
  id: crypto.randomUUID(),
  title: "",
  description: "",
  city: "",
  neighborhood: "",
  type: "Departamento",
  operation: "Alquiler",
  price: 0,
  currency: "USD",
  bedrooms: 0,
  bathrooms: 0,
  area: 0,
  status: "Disponible",
  published: false,
  photos: [],
});

export function OwnerWorkspace({
  store,
  onLogout,
  logoutBusy = false,
  sessionMessage,
  preview = false,
}: {
  store: OwnerStore;
  onLogout?: () => void;
  logoutBusy?: boolean;
  sessionMessage?: string;
  preview?: boolean;
}) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<Property | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Todos");

  async function refresh() {
    const data = await store.list();
    setProperties(data);
    setFailed(false);
  }
  useEffect(() => {
    let active = true;
    store
      .list()
      .then((data) => {
        if (active) {
          setProperties(data);
          setFailed(false);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [store]);

  const filtered = useMemo(
    () =>
      properties.filter((p) => {
        const text = `${p.title} ${p.city} ${p.neighborhood}`.toLocaleLowerCase(
          "es",
        );
        return (
          text.includes(query.trim().toLocaleLowerCase("es")) &&
          (filter === "Todos" ||
            (filter === "Publicados" && p.published) ||
            (filter === "Borradores" && !p.published) ||
            (filter === "Alquilados" && p.status === "Alquilado") ||
            (filter === "Vendidos" && p.status === "Vendido") ||
            (filter === "Ventas" && propertyOperation(p) === "Venta") ||
            (filter === "Alquileres" && propertyOperation(p) === "Alquiler"))
        );
      }),
    [properties, query, filter],
  );

  function startNew() {
    setEditing(emptyProperty());
    setIsNew(true);
    setMessage("");
    window.scrollTo({ top: 0 });
  }
  async function hide(p: Property) {
    if (
      !window.confirm(
        `¿Ocultar “${p.title}” del catálogo? Podrás volver a publicarlo después.`,
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      await store.save({ ...p, published: false }, false);
      await refresh();
      setMessage("Inmueble oculto. Puedes encontrarlo en Borradores.");
    } catch {
      setMessage(
        "No pudimos confirmar el cambio. Recarga el panel y revisa el estado antes de reintentarlo.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function remove(p: Property) {
    if (
      !window.confirm(
        `¿Eliminar definitivamente “${p.title}” y todas sus fotos? Esta acción no se puede deshacer.`,
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      await store.remove(p);
      await refresh();
      setMessage("Inmueble y fotografías eliminados.");
    } catch {
      await refresh().catch(() => {});
      setMessage(
        "La eliminación no se completó. El anuncio puede haber quedado oculto. Revisa el panel antes de reintentarlo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="owner-app">
      {preview && (
        <div className="owner-demo-banner">
          <strong>Demostración del panel</strong>
          <span>
            Datos de ejemplo. Nada se publica ni se guarda en Supabase. Al
            recargar se reinicia.
          </span>
          <Link href="/admin">
            Volver al acceso privado <ArrowRight size={15} />
          </Link>
        </div>
      )}
      <header className="owner-topbar">
        <div className="owner-container">
          <Brand />
          <div className="owner-top-actions">
            <Link href="/" target="_blank" className="owner-view-site">
              Ver mi página <ArrowRight size={16} />
            </Link>
            {onLogout && (
              <button
                type="button"
                className="owner-logout"
                disabled={busy || logoutBusy || Boolean(editing)}
                onClick={onLogout}
              >
                <LogOut size={18} />
                <span>Salir</span>
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="owner-container owner-main">
        {sessionMessage && (
          <p className="notice" role="alert">
            {sessionMessage}
          </p>
        )}
        {editing ? (
          <PropertyEditor
            property={editing}
            isNew={isNew}
            store={store}
            preview={preview}
            onClose={async () => {
              setEditing(null);
              await refresh().catch(() => setFailed(true));
            }}
            onSaved={async (published) => {
              setEditing(null);
              setFilter("Todos");
              setQuery("");
              setMessage(
                preview
                  ? "Prueba completada. Los cambios existen solo en esta demostración; nada se publicó en la web real."
                  : published
                    ? "¡Tu inmueble está publicado! Ya puede verse en el catálogo."
                    : "Borrador guardado. Puedes continuar cuando quieras.",
              );
              await refresh().catch(() => setFailed(true));
              window.scrollTo({ top: 0 });
            }}
          />
        ) : (
          <>
            <section className="owner-greeting">
              <div>
                <span className="eyebrow">
                  <Sparkles size={17} /> TU ESPACIO DE TRABAJO
                </span>
                <h1>Hola, Marielys.</h1>
                <p>
                  Tu próxima venta o alquiler comienza aquí.
                  <br className="owner-mobile-break" /> Vamos a darle un lugar
                  en tu catálogo.
                </p>
              </div>
              <button
                type="button"
                className="button owner-new-button"
                disabled={busy || loading}
                onClick={startNew}
              >
                <Plus size={22} /> Agregar inmueble
              </button>
            </section>
            <OwnerBackup
              store={store}
              preview={preview}
              onBusyChange={setBusy}
              onRestored={refresh}
            />
            <section
              className="owner-stat-grid"
              aria-label="Resumen de inmuebles"
            >
              <div>
                <span className="owner-stat-icon">
                  <House size={23} />
                </span>
                <strong>{properties.length}</strong>
                <span>Inmuebles</span>
              </div>
              <div>
                <span className="owner-stat-icon rose">
                  <LayoutGrid size={23} />
                </span>
                <strong>{properties.filter((p) => p.published).length}</strong>
                <span>Publicados</span>
              </div>
              <div>
                <span className="owner-stat-icon gold">
                  <Pencil size={23} />
                </span>
                <strong>{properties.filter((p) => !p.published).length}</strong>
                <span>Borradores</span>
              </div>
            </section>
            <section
              className="owner-inventory"
              aria-labelledby="inventory-title"
            >
              <div className="owner-inventory-title">
                <div>
                  <h2 id="inventory-title">Mis inmuebles</h2>
                  <p>Edita, organiza y publica a tu ritmo.</p>
                </div>
                <span className="owner-count" aria-live="polite">
                  {countLabel(filtered.length, "resultado", "resultados")}
                </span>
              </div>
              <label className="owner-search">
                <Search size={21} />
                <input
                  type="search"
                  placeholder="Buscar por nombre o ubicación"
                  aria-label="Buscar mis inmuebles"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <div className="owner-filters" aria-label="Filtrar mis inmuebles">
                {[
                  "Todos",
                  "Ventas",
                  "Alquileres",
                  "Publicados",
                  "Borradores",
                  "Alquilados",
                  "Vendidos",
                ].map((value) => (
                  <button
                    type="button"
                    key={value}
                    className={`chip ${filter === value ? "active" : ""}`}
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
              {message && (
                <p className="owner-feedback" role="status">
                  {message}
                </p>
              )}
              {loading ? (
                <div className="owner-empty" role="status">
                  Estamos preparando tus inmuebles…
                </div>
              ) : failed ? (
                <div className="owner-empty">
                  <House size={30} />
                  <h3>No pudimos cargar tus inmuebles.</h3>
                  <p>
                    No hemos mostrado una lista vacía como si no tuvieras
                    anuncios. Revisa la conexión y vuelve a intentar.
                  </p>
                  <button
                    className="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      await refresh().catch(() => setFailed(true));
                      setBusy(false);
                    }}
                  >
                    Reintentar
                  </button>
                </div>
              ) : !filtered.length ? (
                <div className="owner-empty">
                  <span className="owner-welcome-icon">
                    <House size={32} />
                  </span>
                  <h3>
                    {properties.length
                      ? "No encontramos coincidencias."
                      : "Tu primer inmueble empieza aquí."}
                  </h3>
                  <p>
                    {properties.length
                      ? "Prueba otro nombre o cambia el filtro."
                      : "Solo necesitas sus datos y algunas fotos. Te acompañamos paso a paso."}
                  </p>
                  <button
                    className="button"
                    onClick={
                      properties.length
                        ? () => {
                            setQuery("");
                            setFilter("Todos");
                          }
                        : startNew
                    }
                  >
                    {properties.length
                      ? "Limpiar búsqueda"
                      : "Agregar mi primer inmueble"}
                    <Plus size={18} />
                  </button>
                </div>
              ) : (
                <div className="owner-property-grid">
                  {filtered.map((p) => (
                    <article className="owner-property-card" key={p.id}>
                      <div className="owner-card-cover">
                        {p.photos[0] ? (
                          <img
                            src={store.imageUrl(p.photos[0])}
                            alt={p.title}
                            loading="lazy"
                          />
                        ) : (
                          <div className="owner-no-photo">
                            <House size={38} />
                            <span>Agrega las fotos de este inmueble</span>
                          </div>
                        )}
                        <span
                          className={`owner-publication-badge ${p.published ? "published" : ""}`}
                        >
                          {p.published ? "Publicado" : "Borrador"}
                        </span>
                      </div>
                      <div className="owner-card-content">
                        <p className="owner-card-location">
                          <MapPin size={16} />
                          {p.neighborhood ? `${p.neighborhood}, ` : ""}
                          {p.city}
                        </p>
                        <h3>{p.title}</h3>
                        <span className="owner-operation-label">
                          {propertyOperation(p)}
                        </span>
                        <p className="owner-card-price">
                          {money(p.price, p.currency)}{" "}
                          <span>{priceSuffix(p)}</span>
                        </p>
                        <div className="owner-card-features">
                          {p.type !== "Terreno" && (
                            <>
                              <span>
                                <BedDouble size={17} />
                                {p.bedrooms} hab.
                              </span>
                              <span>
                                <Bath size={17} />
                                {countLabel(p.bathrooms, "baño", "baños")}
                              </span>
                            </>
                          )}
                          <span>
                            <Square size={17} />
                            {p.area} m²
                          </span>
                        </div>
                        <span
                          className="owner-availability"
                          data-state={p.status}
                        >
                          {p.status}
                        </span>
                        <div className="owner-card-actions">
                          <button
                            type="button"
                            disabled={busy}
                            className="button button-light"
                            onClick={() => {
                              setEditing({ ...p, photos: [...p.photos] });
                              setIsNew(false);
                              setMessage("");
                              window.scrollTo({ top: 0 });
                            }}
                          >
                            <Pencil size={18} /> Editar inmueble
                          </button>
                          <details className="owner-more">
                            <summary
                              aria-label={`Más opciones para ${p.title}`}
                            >
                              <ChevronDown size={22} />
                            </summary>
                            <div>
                              {p.published && (
                                <button
                                  disabled={busy}
                                  onClick={() => void hide(p)}
                                >
                                  <EyeOff size={18} /> Ocultar anuncio
                                </button>
                              )}
                              <button
                                className="danger"
                                disabled={busy}
                                onClick={() => void remove(p)}
                              >
                                <Trash2 size={18} /> Eliminar inmueble
                              </button>
                            </div>
                          </details>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
            <aside className="owner-tip">
              <Sparkles size={23} />
              <div>
                <strong>Una buena foto hace la diferencia.</strong>
                <p>
                  Usa luz natural, muestra los espacios completos y elige tu
                  mejor foto como portada.
                </p>
              </div>
            </aside>
          </>
        )}
        {!editing && <ReviewsWall admin preview={preview} />}
      </main>
      <footer className="owner-footer">
        Marielys Carvajal · Tu catálogo, siempre contigo.
      </footer>
    </div>
  );
}
