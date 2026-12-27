"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bath,
  BedDouble,
  Camera,
  Check,
  CheckCircle2,
  CloudUpload,
  House,
  ImagePlus,
  MapPin,
  Save,
  ShieldCheck,
  Square,
  Star,
  Trash2,
} from "lucide-react";
import type { OwnerStore } from "@/lib/owner-store";
import { money, type Property } from "@/lib/supabase";
import { preparePropertyPhoto } from "@/lib/property-photo";
import { countLabel, formatCity } from "@/lib/catalog-utils.mjs";
import { PROPERTY_TYPES, propertyTypeLabel } from "@/lib/property-types.mjs";
import {
  PROPERTY_OPERATIONS,
  propertyOperation,
  operationStatuses,
  priceSuffix,
} from "@/lib/property-operations.mjs";

const steps = [
  "El inmueble",
  "Ubicación y precio",
  "Fotografías",
  "Revisar y publicar",
];
const MAX_PHOTOS = 20;

export function PropertyEditor({
  property,
  isNew,
  store,
  onClose,
  onSaved,
  preview,
}: {
  property: Property;
  isNew: boolean;
  store: OwnerStore;
  onClose: () => Promise<void>;
  onSaved: (published: boolean) => Promise<void>;
  preview: boolean;
}) {
  const [draft, setDraft] = useState<Property>({
    ...property,
    type: propertyTypeLabel(property.type),
    operation: propertyOperation(property),
    photos: [...property.photos],
  });
  const [newRecord, setNewRecord] = useState(isNew);
  const [savedPublished, setSavedPublished] = useState(property.published);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [progress, setProgress] = useState("");
  const [dirty, setDirty] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }, [step]);
  useEffect(() => {
    if (message && failed) {
      feedback.current?.focus({ preventScroll: true });
      feedback.current?.scrollIntoView({ block: "center" });
    }
  }, [message, failed]);
  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (dirty || busy) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty, busy]);
  function update<K extends keyof Property>(key: K, value: Property[K]) {
    setDraft((p) => ({ ...p, [key]: value }));
    setDirty(true);
  }
  function notice(text: string, error = false) {
    setMessage(text);
    setFailed(error);
  }
  function invalidStep(): number | null {
    if (
      !PROPERTY_OPERATIONS.includes(draft.operation) ||
      !operationStatuses(draft).includes(draft.status) ||
      !draft.title.trim() ||
      draft.title.length > 120 ||
      draft.description.trim().length < 10 ||
      draft.description.length > 10000
    )
      return 0;
    if (
      !draft.city.trim() ||
      draft.city.length > 100 ||
      draft.neighborhood.length > 100 ||
      !Number.isFinite(draft.price) ||
      draft.price <= 0 ||
      draft.price > 999999999 ||
      !Number.isFinite(draft.area) ||
      draft.area <= 0 ||
      draft.area > 1000000 ||
      !Number.isInteger(draft.bedrooms) ||
      draft.bedrooms < 0 ||
      draft.bedrooms > 100 ||
      !Number.isInteger(draft.bathrooms) ||
      draft.bathrooms < 0 ||
      draft.bathrooms > 100
    )
      return 1;
    return null;
  }
  async function next(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    if (step === 1 && newRecord) {
      const invalid = invalidStep();
      if (invalid !== null) {
        setStep(invalid);
        notice("Completa los datos del inmueble para continuar.", true);
        return;
      }
      setBusy(true);
      try {
        const saved = await store.save(
          {
            ...draft,
            title: draft.title.trim(),
            city: draft.city.trim(),
            published: false,
          },
          true,
        );
        setDraft(saved);
        setNewRecord(false);
        setSavedPublished(false);
        setDirty(false);
        setStep(2);
        notice(
          "Borrador creado. Ahora agrega tus fotos; todavía no aparece en el catálogo.",
        );
      } catch {
        notice(
          "No pudimos guardar el borrador. Tus datos siguen aquí. Revisa tu conexión y vuelve a intentar.",
          true,
        );
      } finally {
        setBusy(false);
      }
    } else setStep((value) => Math.min(value + 1, 3));
  }
  async function finish(published: boolean) {
    const invalid = invalidStep();
    if (invalid !== null) {
      setStep(invalid);
      notice("Revisa los campos obligatorios antes de guardar.", true);
      return;
    }
    if (published && !draft.photos.length) {
      setStep(2);
      notice("Agrega al menos una fotografía antes de publicar.", true);
      return;
    }
    setBusy(true);
    setMessage("");
    let committed = false;
    try {
      const saved = await store.save(
        {
          ...draft,
          title: draft.title.trim(),
          city: draft.city.trim(),
          published,
        },
        newRecord,
      );
      committed = true;
      setDraft(saved);
      setDirty(false);
      setNewRecord(false);
      setSavedPublished(saved.published);
      await onSaved(published);
    } catch {
      notice(
        committed
          ? "Los cambios se guardaron, pero no pudimos actualizar la lista. Vuelve al panel para revisarlos."
          : "No pudimos guardar. Tus datos siguen en pantalla; revisa la conexión e inténtalo otra vez.",
        true,
      );
    } finally {
      setBusy(false);
    }
  }
  async function upload(files: FileList | null) {
    if (!files?.length || busy) return;
    const selected = Array.from(files);
    if (selected.length + draft.photos.length > MAX_PHOTOS) {
      notice(`Puedes agregar hasta ${MAX_PHOTOS} fotos por inmueble.`, true);
      return;
    }
    setBusy(true);
    setMessage("");
    const paths: string[] = [];
    let committed = false;
    try {
      for (let i = 0; i < selected.length; i++) {
        setProgress(`Preparando foto ${i + 1} de ${selected.length}…`);
        const file = await preparePropertyPhoto(selected[i]);
        setProgress(`Subiendo foto ${i + 1} de ${selected.length}…`);
        paths.push(await store.upload(draft.id, file));
      }
      const photos = [...draft.photos, ...paths];
      await store.savePhotos(draft.id, photos);
      committed = true;
      setDraft((p) => ({ ...p, photos }));
      notice(
        `${paths.length === 1 ? "Foto agregada" : `${paths.length} fotos agregadas`}. La primera imagen será tu portada.`,
      );
    } catch (error) {
      let cleanupFailed = false;
      if (paths.length && !committed)
        await store.removePhotos(paths).catch(() => {
          cleanupFailed = true;
        });
      notice(
        cleanupFailed
          ? "La carga no se completó y quedaron archivos pendientes de limpieza. Contacta al administrador."
          : error instanceof Error && !paths.length
            ? error.message
            : "No se completó la carga. Tus otras fotos están a salvo; intenta nuevamente.",
        true,
      );
    } finally {
      setBusy(false);
      setProgress("");
    }
  }
  async function photosChanged(photos: string[], remove?: string) {
    if (savedPublished && !photos.length) {
      notice(
        "Este anuncio está publicado. Ocúltalo desde el panel antes de quitar su última foto.",
        true,
      );
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await store.savePhotos(draft.id, photos);
      setDraft((p) => ({ ...p, photos }));
      if (remove) {
        try {
          await store.removePhotos([remove]);
        } catch {
          notice(
            "Foto retirada del anuncio, pero el archivo necesita limpieza en Storage. Contacta al administrador.",
            true,
          );
          return;
        }
      }
      notice("Fotografías actualizadas.");
    } catch {
      notice(
        "No pudimos actualizar las fotos. Revisa tu conexión e inténtalo nuevamente.",
        true,
      );
    } finally {
      setBusy(false);
    }
  }
  async function close() {
    if (busy) return;
    if (
      dirty &&
      !window.confirm(
        "Hay cambios de texto sin guardar. ¿Quieres salir sin guardarlos? Las fotografías ya guardadas se conservarán.",
      )
    )
      return;
    await onClose();
  }
  function movePhoto(index: number, direction: number) {
    const photos = [...draft.photos];
    [photos[index], photos[index + direction]] = [
      photos[index + direction],
      photos[index],
    ];
    void photosChanged(photos);
  }

  return (
    <section className="owner-editor" aria-labelledby="editor-title">
      <button
        type="button"
        className="owner-back"
        disabled={busy}
        onClick={() => void close()}
      >
        <ArrowLeft size={19} /> Mis inmuebles
      </button>
      <div className="owner-editor-title">
        <span className="eyebrow">
          {isNew ? "UN NUEVO ESPACIO EN TU CATÁLOGO" : "CUIDEMOS LOS DETALLES"}
        </span>
        <h1>{isNew ? "Agrega tu inmueble" : "Edita tu inmueble"}</h1>
        <p>Un paso a la vez. Tú nos cuentas, nosotros lo organizamos.</p>
      </div>
      <ol className="owner-stepper" aria-label="Pasos de la publicación">
        {steps.map((label, index) => (
          <li
            key={label}
            className={
              index === step ? "current" : index < step ? "complete" : ""
            }
            aria-current={index === step ? "step" : undefined}
          >
            <span>{index < step ? <Check size={18} /> : index + 1}</span>
            <strong>{label}</strong>
          </li>
        ))}
      </ol>
      <div className="owner-step-heading">
        <span>Paso {step + 1} de 4</span>
        <h2 id="editor-title" tabIndex={-1} ref={heading}>
          {
            [
              "Cuéntanos sobre el inmueble",
              "Dónde está y cuánto cuesta",
              "Muéstralo con tus mejores fotos",
              "Todo listo para tu publicación",
            ][step]
          }
        </h2>
        <p>
          {
            [
              "Dale un título claro y describe lo que lo hace especial.",
              "Estos datos ayudarán a encontrar a la persona indicada.",
              "Puedes elegir varias fotos de tu galería o tomar una nueva.",
              "Así se verá la información. Revisa los detalles antes de publicar.",
            ][step]
          }
        </p>
      </div>
      {message && (
        <p
          className={`owner-feedback ${failed ? "error" : ""}`}
          role={failed ? "alert" : "status"}
          ref={feedback}
          tabIndex={-1}
        >
          {message}
        </p>
      )}
      <form id="property-wizard" className="owner-step-form" onSubmit={next}>
        <fieldset disabled={busy}>
          {step === 0 && (
            <div className="owner-field-grid">
              <fieldset className="owner-operation-choice full-width">
                <legend>¿Qué quieres publicar?</legend>
                <p>Elige la sección donde aparecerá este inmueble.</p>
                <div>
                  {PROPERTY_OPERATIONS.map((operation) => (
                    <label
                      key={operation}
                      className={
                        draft.operation === operation ? "selected" : ""
                      }
                    >
                      <input
                        type="radio"
                        name="operation"
                        value={operation}
                        checked={draft.operation === operation}
                        onChange={() => {
                          setDraft((current) => ({
                            ...current,
                            operation,
                            status:
                              current.status === "Alquilado" ||
                              current.status === "Vendido"
                                ? "Disponible"
                                : current.status,
                          }));
                          setDirty(true);
                        }}
                      />
                      <span>
                        <strong>
                          {operation === "Venta" ? "Vender" : "Alquilar"}
                        </strong>
                        <small>
                          {operation === "Venta"
                            ? "Precio total de venta"
                            : "Precio de alquiler por mes"}
                        </small>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="form-field full-width">
                Título del anuncio{" "}
                <span className="owner-field-tip">
                  Ejemplo: Departamento luminoso de 2 habitaciones
                </span>
                <input
                  required
                  maxLength={120}
                  value={draft.title}
                  onChange={(e) => update("title", e.target.value)}
                  placeholder="¿Cómo se llama este espacio?"
                  autoComplete="off"
                />
              </label>
              <label className="form-field full-width">
                Tipo de inmueble
                <select
                  value={draft.type}
                  onChange={(e) => {
                    const type = e.target.value as Property["type"];
                    setDraft((current) => ({
                      ...current,
                      type,
                      ...(type === "Terreno"
                        ? { bedrooms: 0, bathrooms: 0 }
                        : {}),
                    }));
                    setDirty(true);
                  }}
                >
                  {PROPERTY_TYPES.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="form-field full-width">
                Descripción y condiciones
                <span className="owner-field-tip">
                  Incluye parqueos, si está amueblado, mascotas, servicios,
                  condiciones y requisitos que correspondan.
                </span>
                <textarea
                  required
                  minLength={10}
                  maxLength={10000}
                  rows={7}
                  value={draft.description}
                  onChange={(e) => update("description", e.target.value)}
                  placeholder={`Describe los espacios, comodidades y condiciones ${draft.operation === "Venta" ? "de la venta" : "del alquiler"}…`}
                />
              </label>
              <div className="owner-description-help">
                <strong>¿No sabes por dónde empezar?</strong>
                <p>
                  Cuenta qué incluye, qué hay cerca y las condiciones para{" "}
                  {draft.operation === "Venta" ? "comprarlo" : "alquilarlo"}.
                </p>
                <button
                  type="button"
                  className="text-link"
                  disabled={Boolean(draft.description.trim())}
                  onClick={() =>
                    update(
                      "description",
                      draft.operation === "Venta"
                        ? "Características del inmueble:\n\nUbicación y entorno:\n\nServicios disponibles:\n\nCondiciones de venta y visitas:\n"
                        : "Características del inmueble:\n\nParqueos y comodidades:\n\nServicios incluidos:\n\nDepósito y requisitos:\n",
                    )
                  }
                >
                  Usar una guía para escribir <ArrowRight size={17} />
                </button>
              </div>
            </div>
          )}
          {step === 1 && (
            <div className="owner-field-grid">
              <label className="form-field">
                Ciudad
                <input
                  required
                  maxLength={100}
                  autoComplete="address-level2"
                  value={draft.city}
                  onChange={(e) => update("city", e.target.value)}
                  onBlur={() => {
                    if (draft.city.trim())
                      update("city", formatCity(draft.city));
                  }}
                  placeholder="Ciudad del inmueble"
                />
              </label>
              <label className="form-field">
                Sector / barrio <span className="owner-optional">Opcional</span>
                <input
                  maxLength={100}
                  value={draft.neighborhood}
                  onChange={(e) => update("neighborhood", e.target.value)}
                  placeholder="Sector o zona"
                />
              </label>
              <label className="form-field">
                {draft.operation === "Venta"
                  ? "Precio de venta"
                  : "Precio mensual"}
                <input
                  required
                  type="number"
                  inputMode="decimal"
                  min="1"
                  max="999999999"
                  step="0.01"
                  value={draft.price || ""}
                  onChange={(e) => update("price", Number(e.target.value))}
                  placeholder="Ej. 850"
                />
              </label>
              <label className="form-field">
                Moneda
                <select
                  value={draft.currency}
                  onChange={(e) =>
                    update("currency", e.target.value as Property["currency"])
                  }
                >
                  <option value="USD">Dólares · USD</option>
                  <option value="DOP">Pesos dominicanos · DOP</option>
                </select>
              </label>
              {draft.type !== "Terreno" && (
                <>
                  <label className="form-field">
                    Habitaciones
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max="100"
                      value={draft.bedrooms}
                      onChange={(e) =>
                        update("bedrooms", Number(e.target.value))
                      }
                    />
                  </label>
                  <label className="form-field">
                    Baños
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max="100"
                      value={draft.bathrooms}
                      onChange={(e) =>
                        update("bathrooms", Number(e.target.value))
                      }
                    />
                  </label>
                </>
              )}
              <label className="form-field">
                Superficie en m²
                <input
                  required
                  type="number"
                  inputMode="decimal"
                  min="1"
                  max="1000000"
                  step="0.01"
                  value={draft.area || ""}
                  onChange={(e) => update("area", Number(e.target.value))}
                  placeholder="Ej. 95"
                />
              </label>
              <label className="form-field">
                Disponibilidad
                <select
                  value={draft.status}
                  onChange={(e) =>
                    update("status", e.target.value as Property["status"])
                  }
                >
                  {operationStatuses(draft).map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <p className="owner-field-note full-width">
                <ShieldCheck size={20} /> No publiques direcciones privadas,
                documentos ni datos personales de terceros.
              </p>
            </div>
          )}
          {step === 2 && (
            <>
              <div className="owner-upload-zone">
                <span className="owner-welcome-icon">
                  <CloudUpload size={33} />
                </span>
                <h3>Las fotos cuentan la historia.</h3>
                <p>
                  Hasta {MAX_PHOTOS} fotos por inmueble. Las optimizamos antes
                  de subirlas para ahorrar datos.
                </p>
                <div className="owner-upload-actions">
                  <button
                    className="button"
                    type="button"
                    onClick={() => fileInput.current?.click()}
                  >
                    <ImagePlus size={21} /> Elegir de mi galería
                  </button>
                  <button
                    type="button"
                    className="button button-light"
                    onClick={() => cameraInput.current?.click()}
                  >
                    <Camera size={21} /> Tomar una foto
                  </button>
                </div>
                <input
                  ref={fileInput}
                  className="owner-hidden-input"
                  tabIndex={-1}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                  multiple
                  aria-label="Seleccionar fotos de la galería"
                  onChange={(e) => {
                    void upload(e.target.files);
                    e.target.value = "";
                  }}
                />
                <input
                  ref={cameraInput}
                  className="owner-hidden-input"
                  tabIndex={-1}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  aria-label="Tomar una fotografía"
                  onChange={(e) => {
                    void upload(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>
              {progress && (
                <div className="owner-upload-progress" role="status">
                  <span className="owner-spinner" />
                  {progress}
                </div>
              )}
              <div className="owner-photo-heading">
                <h3>Tus fotografías</h3>
                <span>
                  {draft.photos.length} de {MAX_PHOTOS}
                </span>
              </div>
              <p className="owner-photo-tip">
                La primera es tu portada. Usa las flechas para ordenarlas, sin
                tener que arrastrar.
              </p>
              <div className="owner-photo-grid">
                {draft.photos.map((path, index) => (
                  <article className="owner-photo-tile" key={path}>
                    <div className="owner-photo-image">
                      <img
                        src={store.imageUrl(path)}
                        alt={`Foto ${index + 1} del inmueble`}
                      />
                      {index === 0 && (
                        <span>
                          <Star size={15} /> Portada
                        </span>
                      )}
                    </div>
                    <div className="owner-photo-controls">
                      <button
                        type="button"
                        aria-label={`Mover foto ${index + 1} antes`}
                        disabled={busy || index === 0}
                        onClick={() => movePhoto(index, -1)}
                      >
                        <ArrowUp size={19} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Mover foto ${index + 1} después`}
                        disabled={busy || index === draft.photos.length - 1}
                        onClick={() => movePhoto(index, 1)}
                      >
                        <ArrowDown size={19} />
                      </button>
                      <button
                        type="button"
                        className="danger"
                        aria-label={`Eliminar foto ${index + 1}`}
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm("¿Eliminar esta fotografía?"))
                            void photosChanged(
                              draft.photos.filter((p) => p !== path),
                              path,
                            );
                        }}
                      >
                        <Trash2 size={19} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="owner-set-cover"
                      disabled={busy || index === 0}
                      onClick={() =>
                        void photosChanged([
                          path,
                          ...draft.photos.filter((p) => p !== path),
                        ])
                      }
                    >
                      {index === 0 ? (
                        <>
                          <Check size={17} /> Tu portada
                        </>
                      ) : (
                        <>
                          <Star size={17} /> Elegir como portada
                        </>
                      )}
                    </button>
                  </article>
                ))}
              </div>
              <p className="owner-field-note">
                <ShieldCheck size={20} /> Las fotos se guardan al subirlas y sus
                enlaces son públicos. Si editas un anuncio publicado, los
                cambios de fotos se verán inmediatamente. No subas información
                privada.
              </p>
              <p className="owner-photo-tip">
                Aceptamos JPG, PNG y WebP. Fotos originales de hasta 25 MB; se
                convierten a JPG de hasta 1920 px y menos de 5 MB. HEIC depende
                de la compatibilidad del navegador.
              </p>
            </>
          )}
          {step === 3 && (
            <div className="owner-review">
              <article className="owner-review-card">
                {draft.photos[0] ? (
                  <img
                    className="owner-review-cover"
                    src={store.imageUrl(draft.photos[0])}
                    alt={`Portada de ${draft.title}`}
                  />
                ) : (
                  <div className="owner-review-no-photo">
                    <House size={40} />
                    <p>
                      Todavía no hay fotos. Puedes guardar un borrador o volver
                      para agregarlas.
                    </p>
                  </div>
                )}
                <div className="owner-review-content">
                  <span className="eyebrow">
                    {draft.type} · {draft.operation} · {draft.status}
                  </span>
                  <h3>{draft.title}</h3>
                  <p>
                    <MapPin size={17} />{" "}
                    {draft.neighborhood ? `${draft.neighborhood}, ` : ""}
                    {draft.city}
                  </p>
                  <strong>
                    {money(draft.price, draft.currency)}{" "}
                    <small>{priceSuffix(draft)}</small>
                  </strong>
                  <div className="owner-card-features">
                    {draft.type !== "Terreno" && (
                      <>
                        <span>
                          <BedDouble size={19} />
                          {draft.bedrooms} hab.
                        </span>
                        <span>
                          <Bath size={19} />
                          {countLabel(draft.bathrooms, "baño", "baños")}
                        </span>
                      </>
                    )}
                    <span>
                      <Square size={19} />
                      {draft.area} m²
                    </span>
                  </div>
                  <p className="description">{draft.description}</p>
                  <span className="owner-review-count">
                    {countLabel(
                      draft.photos.length,
                      "fotografía",
                      "fotografías",
                    )}{" "}
                    en la galería
                  </span>
                </div>
              </article>
              <div className="owner-publish-note">
                <CheckCircle2 size={26} />
                <div>
                  <h3>
                    {preview
                      ? "Estás en una demostración"
                      : "Tú decides cuándo publicarlo"}
                  </h3>
                  <p>
                    {preview
                      ? "Puedes probar el proceso, pero nada llegará a la web real ni a Supabase."
                      : "Al publicar, el inmueble aparecerá en tu página. Si prefieres continuar después, guárdalo como borrador."}
                  </p>
                </div>
              </div>
            </div>
          )}
        </fieldset>
      </form>
      <footer className="owner-wizard-actions">
        <div>
          <button
            type="button"
            className="button button-light owner-previous"
            disabled={busy}
            onClick={() =>
              step ? (setStep(step - 1), setMessage("")) : void close()
            }
          >
            <ArrowLeft size={18} />
            {step ? "Anterior" : "Salir"}
          </button>
          {step < 3 ? (
            <button
              className="button owner-next"
              type="submit"
              form="property-wizard"
              disabled={busy}
            >
              {busy
                ? "Guardando…"
                : step === 2
                  ? "Revisar publicación"
                  : "Continuar"}
              <ArrowRight size={19} />
            </button>
          ) : (
            <button
              className="button owner-next"
              type="button"
              disabled={busy || !draft.photos.length}
              onClick={() => void finish(true)}
            >
              <Check size={20} />
              {busy
                ? "Guardando…"
                : savedPublished
                  ? "Guardar cambios"
                  : "Publicar inmueble"}
            </button>
          )}
        </div>
        {step >= 2 && (
          <button
            type="button"
            className="owner-save-draft"
            disabled={busy}
            onClick={() => {
              if (
                savedPublished &&
                !window.confirm(
                  "Guardar como borrador ocultará este anuncio del catálogo. ¿Continuar?",
                )
              )
                return;
              void finish(false);
            }}
          >
            <Save size={17} />
            {savedPublished
              ? "Guardar y ocultar anuncio"
              : "Guardar borrador y salir"}
          </button>
        )}
        <span>
          {busy
            ? progress || "Guardando tus cambios…"
            : step < 2
              ? newRecord
                ? "Crearemos un borrador al continuar a las fotos."
                : "Los cambios de texto se guardan al terminar la revisión."
              : "Las fotos se guardan al modificarlas. Guarda también los cambios de texto."}
        </span>
      </footer>
    </section>
  );
}
