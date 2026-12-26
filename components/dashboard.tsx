"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  LogOut,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { Brand } from "./brand";
import {
  configured,
  getSupabase,
  money,
  photoUrl,
  type Property,
} from "@/lib/supabase";

const db = configured ? getSupabase() : null;
const initial: Omit<Property, "id"> = {
  title: "",
  description: "",
  city: "",
  neighborhood: "",
  type: "Apartamento",
  price: 0,
  currency: "USD",
  bedrooms: 0,
  bathrooms: 0,
  area: 0,
  status: "Disponible",
  published: false,
  photos: [],
};
const MAX_PHOTOS = 20;

export function Dashboard() {
  const [ready, setReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [editing, setEditing] = useState<Property | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function notify(text: string, ok = false) {
    setMessage(text);
    setSuccess(ok);
  }
  async function load() {
    if (!db) return;
    const { data, error } = await db
      .from("properties")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    setProperties(data ?? []);
  }
  useEffect(() => {
    if (!db) {
      setReady(true);
      return;
    }
    let active = true;
    async function initialize() {
      try {
        const {
          data: { session },
          error,
        } = await db!.auth.getSession();
        if (error) throw error;
        if (session) {
          const { data: isOwner, error: authError } =
            await db!.rpc("is_site_owner");
          if (authError) throw authError;
          if (isOwner && active) {
            setAuthorized(true);
            await load();
          } else {
            await db!.auth.signOut();
          }
        }
      } catch {
        if (active)
          notify(
            "No pudimos verificar la sesión. Revisa la conexión y la configuración de Supabase.",
          );
      } finally {
        if (active) setReady(true);
      }
    }
    void initialize();
    const { data: listener } = db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && active) {
        setAuthorized(false);
        setProperties([]);
        setEditing(null);
      }
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    if (!db) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) {
        notify("No se pudo iniciar sesión. Verifica tu correo y contraseña.");
        return;
      }
      const { data, error: ownerError } = await db.rpc("is_site_owner");
      if (ownerError || !data) {
        await db.auth.signOut();
        notify(
          "Esta cuenta no tiene acceso al panel. Revisa la asignación del propietario en Supabase.",
        );
        return;
      }
      setAuthorized(true);
      setPassword("");
      await load();
    } catch {
      notify("No pudimos conectar con el servicio. Intenta nuevamente.");
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    const { error } = await db!.auth.signOut();
    if (error) notify("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    else {
      setAuthorized(false);
      setEditing(null);
      setProperties([]);
      setMessage("");
    }
    setBusy(false);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!db || !editing) return;
    if (editing.published && !editing.photos.length) {
      notify(
        "Agrega al menos una foto antes de publicar. Puedes guardar primero como borrador.",
      );
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { created_at: _created, ...payload } = editing;
      const response = isNew
        ? await db.from("properties").insert(payload).select().single()
        : await db
            .from("properties")
            .update(payload)
            .eq("id", editing.id)
            .select()
            .single();
      if (response.error) throw response.error;
      setEditing(response.data);
      setIsNew(false);
      await load();
      notify(
        "Inmueble guardado. Los cambios publicados ya están disponibles en el catálogo.",
        true,
      );
    } catch {
      notify(
        "No se pudo guardar el inmueble. Revisa los campos y los permisos de Supabase.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function upload(files: FileList | null) {
    if (!files?.length || !editing || !db) return;
    const selectedFiles = Array.from(files);
    if (selectedFiles.length + editing.photos.length > MAX_PHOTOS) {
      notify(`Puedes agregar hasta ${MAX_PHOTOS} fotos por inmueble.`);
      return;
    }
    if (
      selectedFiles.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 5 * 1024 * 1024,
      )
    ) {
      notify("Usa imágenes JPG, PNG o WebP de hasta 5 MB cada una.");
      return;
    }
    setBusy(true);
    setMessage("");
    let uploaded: string[] = [];
    let committed = false;
    try {
      for (const file of selectedFiles) {
        const ext =
          file.type === "image/png"
            ? "png"
            : file.type === "image/webp"
              ? "webp"
              : "jpg";
        const path = `${editing.id}/${crypto.randomUUID()}.${ext}`;
        const { error } = await db.storage
          .from("property-photos")
          .upload(path, file, { contentType: file.type });
        if (error) throw error;
        uploaded.push(path);
      }
      const photos = [...editing.photos, ...uploaded];
      const { data, error } = await db
        .from("properties")
        .update({ photos })
        .eq("id", editing.id)
        .select("photos")
        .single();
      if (error) throw error;
      committed = true;
      setEditing({ ...editing, photos: data.photos });
      await load();
      notify("Fotos agregadas. La primera imagen es la portada.", true);
    } catch {
      if (uploaded.length && !committed) {
        const { error } = await db.storage
          .from("property-photos")
          .remove(uploaded);
        notify(
          error
            ? "No se completó la carga y algunas fotos necesitan limpieza en Storage."
            : "No se completó la carga. Intenta nuevamente.",
        );
      } else
        notify(
          committed
            ? "Fotos guardadas; no pudimos actualizar la lista. Recarga el panel."
            : "No se completó la carga. Intenta nuevamente.",
        );
    } finally {
      setBusy(false);
    }
  }
  async function changePhotos(photos: string[], remove?: string) {
    if (!db || !editing) return;
    setBusy(true);
    setMessage("");
    try {
      if (editing.published && !photos.length) {
        notify(
          "No puedes quitar la última foto de un inmueble publicado. Ocúltalo y guarda primero.",
        );
        return;
      }
      const { error } = await db
        .from("properties")
        .update({ photos })
        .eq("id", editing.id)
        .select("id")
        .single();
      if (error) throw error;
      setEditing({ ...editing, photos });
      if (remove) {
        const { error: cleanupError } = await db.storage
          .from("property-photos")
          .remove([remove]);
        if (cleanupError) {
          notify(
            "Foto retirada del anuncio, pero no se pudo borrar el archivo de Storage. Revisa Storage antes de continuar.",
          );
          return;
        }
      }
      await load();
      notify("Fotografías actualizadas.", true);
    } catch {
      notify("No se pudieron actualizar las fotografías.");
    } finally {
      setBusy(false);
    }
  }
  async function deleteProperty(p: Property) {
    if (
      !db ||
      !window.confirm(
        `¿Eliminar definitivamente “${p.title}” y sus fotografías? Esta acción no se puede deshacer.`,
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      // Unpublish first so a failed storage deletion cannot leave broken public images.
      const { error: hideError } = await db
        .from("properties")
        .update({ published: false })
        .eq("id", p.id)
        .select("id")
        .single();
      if (hideError) throw hideError;
      const { data: files, error: listError } = await db.storage
        .from("property-photos")
        .list(p.id, { limit: 1000 });
      if (listError) throw listError;
      if (files?.length) {
        const { error: removeError } = await db.storage
          .from("property-photos")
          .remove(files.map((f) => `${p.id}/${f.name}`));
        if (removeError) throw removeError;
      }
      const { error: deleteError } = await db
        .from("properties")
        .delete()
        .eq("id", p.id)
        .select("id")
        .single();
      if (deleteError) throw deleteError;
      if (editing?.id === p.id) setEditing(null);
      await load();
      notify("Inmueble y fotografías eliminados.", true);
    } catch {
      await load().catch(() => {});
      notify(
        "No se completó la eliminación. El inmueble puede haber quedado oculto; revisa el panel y Storage antes de reintentarlo.",
      );
    } finally {
      setBusy(false);
    }
  }
  function update<K extends keyof Property>(key: K, value: Property[K]) {
    if (editing) setEditing({ ...editing, [key]: value });
  }
  function closeEditor() {
    if (
      window.confirm(
        "¿Cerrar el editor? Se perderán los cambios de texto no guardados. Las fotos se guardan al modificarlas.",
      )
    ) {
      setEditing(null);
      setMessage("");
    }
  }

  return (
    <div className="admin-shell container">
      <header className="admin-header">
        <Brand />
        <div className="admin-header-actions">
          <Link
            className="button button-light button-small"
            href="/"
            target="_blank"
          >
            Ver sitio
          </Link>
          {authorized && (
            <button
              disabled={busy}
              className="button button-light button-small"
              onClick={logout}
            >
              <LogOut size={15} /> Salir
            </button>
          )}
        </div>
      </header>
      <main className="admin-main">
        {!configured ? (
          <div className="admin-pending">
            <span className="eyebrow">PANEL PRIVADO</span>
            <h1>Preparemos tu espacio de trabajo.</h1>
            <p>
              El panel está listo para conectar con Supabase. Configura las
              variables de entorno, ejecuta la migración y asigna la cuenta del
              propietario siguiendo el README del repositorio.
            </p>
            <Link href="/" className="button button-light">
              Volver al sitio
            </Link>
          </div>
        ) : !ready ? (
          <p role="status">Verificando sesión…</p>
        ) : !authorized ? (
          <form className="login-card" onSubmit={login}>
            <span className="eyebrow">SOLO PARA EL PROPIETARIO</span>
            <h1>Bienvenida, Marielys.</h1>
            <p>Ingresa para administrar tus inmuebles.</p>
            <label className="form-field">
              Correo electrónico
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="form-field">
              Contraseña
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button disabled={busy} className="button" type="submit">
              {busy ? "Ingresando…" : "Iniciar sesión"}
              <ArrowRight size={16} />
            </button>
            <p style={{ marginTop: 20, marginBottom: 0 }}>
              Acceso por invitación. No hay registro público.
            </p>
            {message && (
              <div className="notice" role="alert">
                {message}
              </div>
            )}
          </form>
        ) : (
          <>
            <div className="admin-title">
              <div>
                <span className="eyebrow">TU ESPACIO DE TRABAJO</span>
                <h1>{editing ? "Editar inmueble" : "Mis inmuebles"}</h1>
                <p>Administra tu catálogo de alquileres y sus fotografías.</p>
              </div>
              {!editing && (
                <button
                  disabled={busy}
                  className="button"
                  onClick={() => {
                    setEditing({
                      ...initial,
                      id: crypto.randomUUID(),
                      photos: [],
                    });
                    setIsNew(true);
                    setMessage("");
                  }}
                >
                  <Plus size={18} /> Agregar inmueble
                </button>
              )}
            </div>
            {message && (
              <div
                className={`notice ${success ? "success" : ""}`}
                role="status"
                aria-live="polite"
              >
                {message}
              </div>
            )}
            {editing ? (
              <>
                <form className="editor" onSubmit={save}>
                  <fieldset
                    disabled={busy}
                    style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
                  >
                    <div className="form-grid">
                      <label className="form-field full-width">
                        Título del anuncio
                        <input
                          maxLength={120}
                          required
                          value={editing.title}
                          onChange={(e) => update("title", e.target.value)}
                          placeholder="Ej. Apartamento luminoso con balcón"
                        />
                      </label>
                      <label className="form-field">
                        Tipo de inmueble
                        <select
                          value={editing.type}
                          onChange={(e) =>
                            update("type", e.target.value as Property["type"])
                          }
                        >
                          {["Apartamento", "Casa", "Local", "Oficina"].map(
                            (v) => (
                              <option key={v}>{v}</option>
                            ),
                          )}
                        </select>
                      </label>
                      <label className="form-field">
                        Estado
                        <select
                          value={editing.status}
                          onChange={(e) =>
                            update(
                              "status",
                              e.target.value as Property["status"],
                            )
                          }
                        >
                          {["Disponible", "Reservado", "Alquilado"].map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </label>
                      <label className="form-field">
                        Ciudad
                        <input
                          required
                          maxLength={100}
                          value={editing.city}
                          onChange={(e) => update("city", e.target.value)}
                        />
                      </label>
                      <label className="form-field">
                        Sector / barrio
                        <input
                          maxLength={100}
                          value={editing.neighborhood}
                          onChange={(e) =>
                            update("neighborhood", e.target.value)
                          }
                        />
                      </label>
                      <label className="form-field">
                        Precio mensual
                        <input
                          type="number"
                          required
                          min="1"
                          max="999999999"
                          step="0.01"
                          value={editing.price || ""}
                          onChange={(e) =>
                            update("price", Number(e.target.value))
                          }
                        />
                      </label>
                      <label className="form-field">
                        Moneda
                        <select
                          value={editing.currency}
                          onChange={(e) =>
                            update(
                              "currency",
                              e.target.value as Property["currency"],
                            )
                          }
                        >
                          <option>USD</option>
                          <option>DOP</option>
                        </select>
                      </label>
                      <label className="form-field">
                        Habitaciones
                        <input
                          type="number"
                          required
                          min="0"
                          max="100"
                          value={editing.bedrooms}
                          onChange={(e) =>
                            update("bedrooms", Number(e.target.value))
                          }
                        />
                      </label>
                      <label className="form-field">
                        Baños
                        <input
                          type="number"
                          required
                          min="0"
                          max="100"
                          value={editing.bathrooms}
                          onChange={(e) =>
                            update("bathrooms", Number(e.target.value))
                          }
                        />
                      </label>
                      <label className="form-field">
                        Superficie (m²)
                        <input
                          type="number"
                          required
                          min="1"
                          max="1000000"
                          step="0.01"
                          value={editing.area || ""}
                          onChange={(e) =>
                            update("area", Number(e.target.value))
                          }
                        />
                      </label>
                      <label className="form-field full-width">
                        Descripción y condiciones de alquiler
                        <textarea
                          required
                          minLength={10}
                          maxLength={10000}
                          value={editing.description}
                          onChange={(e) =>
                            update("description", e.target.value)
                          }
                          placeholder="Describe el inmueble, servicios incluidos, depósito y requisitos."
                        />
                      </label>
                      <label className="checkbox-field full-width">
                        <input
                          type="checkbox"
                          checked={editing.published}
                          onChange={(e) =>
                            update("published", e.target.checked)
                          }
                        />{" "}
                        Publicar en el catálogo (requiere al menos una foto)
                      </label>
                    </div>
                    <div className="editor-actions">
                      <button
                        type="button"
                        className="button button-light"
                        onClick={closeEditor}
                      >
                        Cerrar
                      </button>
                      <button type="submit" className="button">
                        <Save size={16} />
                        {busy ? "Guardando…" : "Guardar inmueble"}
                      </button>
                    </div>
                  </fieldset>
                </form>
                <section className="editor photo-manager">
                  <h3>
                    Fotografías · {editing.photos.length}/{MAX_PHOTOS}
                  </h3>
                  <p>
                    {isNew
                      ? "Guarda primero el inmueble como borrador para agregar sus fotos."
                      : "La primera foto es la portada. Los cambios de fotos se guardan inmediatamente. JPG, PNG o WebP, máximo 5 MB por foto. Las fotografías tienen enlaces públicos: no subas documentos ni información privada."}
                  </p>
                  {!isNew && (
                    <>
                      <label className="upload-label">
                        <Upload size={18} />
                        <input
                          aria-label="Subir fotografías"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          disabled={busy}
                          onChange={(e) => {
                            void upload(e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      <div className="admin-photos">
                        {editing.photos.map((path, i) => (
                          <div className="admin-photo" key={path}>
                            <img
                              src={photoUrl(path)}
                              alt={`Foto ${i + 1} del inmueble`}
                            />
                            <span>{i === 0 ? "Portada" : `Foto ${i + 1}`}</span>
                            <div className="admin-photo-actions">
                              <button
                                disabled={busy || i === 0}
                                onClick={() => {
                                  const photos = [...editing.photos];
                                  [photos[i - 1], photos[i]] = [
                                    photos[i],
                                    photos[i - 1],
                                  ];
                                  void changePhotos(photos);
                                }}
                                aria-label={`Mover foto ${i + 1} antes`}
                              >
                                <ArrowLeft size={13} />
                              </button>
                              <button
                                disabled={
                                  busy || i === editing.photos.length - 1
                                }
                                onClick={() => {
                                  const photos = [...editing.photos];
                                  [photos[i], photos[i + 1]] = [
                                    photos[i + 1],
                                    photos[i],
                                  ];
                                  void changePhotos(photos);
                                }}
                                aria-label={`Mover foto ${i + 1} después`}
                              >
                                <ArrowRight size={13} />
                              </button>
                              <button
                                disabled={busy}
                                onClick={() =>
                                  void changePhotos([
                                    path,
                                    ...editing.photos.filter((p) => p !== path),
                                  ])
                                }
                              >
                                Portada
                              </button>
                              <button
                                className="danger"
                                disabled={busy}
                                onClick={() => {
                                  if (
                                    window.confirm("¿Eliminar esta fotografía?")
                                  )
                                    void changePhotos(
                                      editing.photos.filter((p) => p !== path),
                                      path,
                                    );
                                }}
                                aria-label={`Eliminar foto ${i + 1}`}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              </>
            ) : (
              <>
                <div className="admin-stats">
                  <div>
                    <strong>{properties.length}</strong>Inmuebles
                  </div>
                  <div>
                    <strong>
                      {properties.filter((p) => p.published).length}
                    </strong>
                    Publicados
                  </div>
                  <div>
                    <strong>
                      {
                        properties.filter((p) => p.status === "Disponible")
                          .length
                      }
                    </strong>
                    Disponibles
                  </div>
                </div>
                <div className="admin-list">
                  {!properties.length && (
                    <div className="empty-state">
                      <h3>Tu catálogo comienza aquí.</h3>
                      <p>Agrega tu primer inmueble y sus fotografías.</p>
                    </div>
                  )}
                  {properties.map((p) => (
                    <article className="admin-property" key={p.id}>
                      {p.photos[0] && (
                        <img src={photoUrl(p.photos[0])} alt="" />
                      )}
                      <div className="admin-property-info">
                        <h3>{p.title}</h3>
                        <p>
                          {p.city} · {money(p.price, p.currency)} / mes
                        </p>
                        <span className="status muted">
                          {p.published ? "Publicado" : "Borrador"} · {p.status}
                        </span>
                      </div>
                      <button
                        disabled={busy}
                        className="icon-button"
                        onClick={() => {
                          setEditing({ ...p });
                          setIsNew(false);
                          setMessage("");
                        }}
                        aria-label={`Editar ${p.title}`}
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        disabled={busy}
                        className="icon-button danger"
                        onClick={() => void deleteProperty(p)}
                        aria-label={`Eliminar ${p.title}`}
                      >
                        <Trash2 size={17} />
                      </button>
                    </article>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
