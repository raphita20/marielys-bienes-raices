"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FolderOpen, ShieldCheck, Upload } from "lucide-react";
import type { OwnerStore } from "@/lib/owner-store";
import { SUPABASE_PROJECT_URL, type Property } from "@/lib/supabase";
import {
  BACKUP_REMINDER_DAYS,
  MAX_BACKUP_BYTES,
  createOwnerBackup,
  readOwnerBackup,
  restoreOwnerBackup,
} from "@/lib/owner-backup.mjs";

type ParsedBackup = Awaited<ReturnType<typeof readOwnerBackup>>;
const day = 24 * 60 * 60 * 1000;

export function OwnerBackup({
  store,
  preview,
  onBusyChange,
  onRestored,
}: {
  store: OwnerStore;
  preview: boolean;
  onBusyChange: (busy: boolean) => void;
  onRestored: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState(0);
  const [clock, setClock] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [download, setDownload] = useState<{
    url: string;
    name: string;
    createdAt: string;
  } | null>(null);
  const [backup, setBackup] = useState<ParsedBackup | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [hideOthers, setHideOthers] = useState(false);
  const [otherCount, setOtherCount] = useState(0);
  const [conflicts, setConflicts] = useState(0);
  const [reviewedCatalog, setReviewedCatalog] = useState<Property[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const downloadUrl = useRef<string | null>(null);
  const storageKey = `mc.owner.backup-confirmed.v1${preview ? ".demo" : ""}`;
  const source = preview ? "demo" : SUPABASE_PROJECT_URL;
  const due =
    clock > 0 && (!last || clock - last >= BACKUP_REMINDER_DAYS * day);

  useEffect(() => {
    function update() {
      const now = Date.now();
      setClock(now);
      try {
        const value = Number(localStorage.getItem(storageKey));
        setLast(value > 0 && value <= now ? value : 0);
      } catch {
        setLast(0);
      }
    }
    update();
    const timer = window.setInterval(update, 60000);
    window.addEventListener("storage", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("storage", update);
    };
  }, [storageKey]);
  useEffect(
    () => () => {
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
    },
    [],
  );

  function working(value: boolean) {
    setBusy(value);
    onBusyChange(value);
  }

  async function prepare() {
    working(true);
    setError("");
    setMessage("");
    setDownload(null);
    if (downloadUrl.current) {
      URL.revokeObjectURL(downloadUrl.current);
      downloadUrl.current = null;
    }
    try {
      const { bytes, manifest } = await createOwnerBackup(store, {
        preview,
        projectUrl: source,
        onProgress: setProgress,
      });
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(bytes).buffer], { type: "application/zip" }),
      );
      downloadUrl.current = url;
      const name = `marielys-${preview ? "demostracion-" : ""}copia-${new Date().toISOString().replace(/[:.]/g, "-")}.zip`;
      setDownload({ url, name, createdAt: manifest.createdAt });
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setMessage(
        "Archivo preparado. Comprueba que se guardó completo en Descargas y conserva otra copia en un lugar privado.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No pudimos completar la copia. No se marcará como realizada.",
      );
    } finally {
      working(false);
      setProgress("");
    }
  }

  function confirmSaved() {
    if (!download) return;
    try {
      const now = Date.now();
      const created = Date.parse(download.createdAt);
      localStorage.setItem(storageKey, String(created));
      setLast(created);
      setClock(now);
      setMessage(
        "Confirmación guardada. El recordatorio volverá a los 15 días de esta copia en este navegador.",
      );
    } catch {
      setError(
        "La copia está preparada, pero el navegador no permitió guardar la fecha del recordatorio.",
      );
    }
  }

  async function inspect(file?: File) {
    if (!file) return;
    working(true);
    setError("");
    setMessage("");
    setBackup(null);
    setConfirmation("");
    setAccepted(false);
    setHideOthers(false);
    try {
      if (file.size > MAX_BACKUP_BYTES)
        throw new Error(
          "El ZIP supera los 250 MB admitidos. Contacta al administrador para recuperar una copia de mayor tamaño.",
        );
      setProgress("Comprobando el archivo y todas sus fotografías…");
      const parsed = await readOwnerBackup(
        new Uint8Array(await file.arrayBuffer()),
        { preview, projectUrl: source },
      );
      const current = await store.list();
      setReviewedCatalog(current);
      const ids = new Set(
        parsed.manifest.properties.map((p: { id: string }) => p.id),
      );
      setOtherCount(
        current.filter((p) => !ids.has(p.id) && p.published).length,
      );
      setConflicts(current.filter((p) => ids.has(p.id)).length);
      setBackup(parsed);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "El archivo no es una copia válida. No se cambió nada.",
      );
    } finally {
      working(false);
      setProgress("");
    }
  }

  async function restore() {
    if (!backup || confirmation !== "RESTAURAR" || !accepted) return;
    working(true);
    setError("");
    setMessage("");
    try {
      await restoreOwnerBackup(backup, store, {
        hideOthers,
        onProgress: setProgress,
        expectedCatalog: reviewedCatalog,
      });
      setBackup(null);
      setConfirmation("");
      setAccepted(false);
      setMessage(
        "Recuperación completada: datos, fotos, portadas, orden y estados de publicación restaurados. Comprueba el catálogo público.",
      );
      await onRestored().catch(() =>
        setMessage(
          "La recuperación terminó, pero no pudimos actualizar la lista. Recarga el panel para revisarla.",
        ),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No pudimos completar la recuperación. Conserva el archivo ZIP.",
      );
    } finally {
      working(false);
      setProgress("");
    }
  }

  return (
    <section className="owner-backup" aria-labelledby="backup-title">
      <div className="owner-backup-heading">
        <div>
          <h2 id="backup-title">
            <ShieldCheck size={22} /> Copias de seguridad
          </h2>
          <p>
            {due
              ? "Es momento de guardar una copia de tus inmuebles y fotografías."
              : last
                ? `Última copia confirmada en este navegador: ${new Date(last).toLocaleDateString("es-EC")}.`
                : "Guarda tus inmuebles y fotografías en un solo archivo."}
          </p>
        </div>
        <button
          type="button"
          className="button button-light"
          disabled={busy}
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
        >
          {open ? "Cerrar opciones" : "Ver opciones"}
        </button>
      </div>
      {due && (
        <p className="owner-backup-reminder" role="status">
          Recordatorio: guarda una copia cada 15 días. No se descargará ningún
          archivo hasta que tú lo solicites.
        </p>
      )}
      {open && (
        <div className="owner-backup-options">
          <p>
            El ZIP conserva tus inmuebles, precios, ventas y alquileres,
            descripciones, fotografías guardadas, portadas, orden y estado de
            publicación. Puede incluir borradores: no lo compartas públicamente.
          </p>
          <div className="owner-backup-actions">
            <button
              type="button"
              className="button"
              disabled={busy}
              onClick={() => void prepare()}
            >
              <Download size={19} /> Descargar copia de seguridad
            </button>
            <button
              type="button"
              className="button button-light"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              <FolderOpen size={19} /> Recuperar una copia
            </button>
          </div>
          <input
            type="file"
            accept=".zip,application/zip"
            hidden
            ref={input}
            aria-label="Seleccionar copia de seguridad ZIP"
            onChange={(event) => {
              void inspect(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          {download && (
            <div className="owner-backup-download">
              <p>
                Si no comenzó la descarga,{" "}
                <a href={download.url} download={download.name}>
                  descarga el ZIP aquí
                </a>
                .
              </p>
              <button
                type="button"
                className="button button-light"
                disabled={busy}
                onClick={confirmSaved}
              >
                Ya guardé mi copia
              </button>
            </div>
          )}
          <details className="owner-backup-help">
            <summary>¿Cómo recupero todo como estaba?</summary>
            <ol>
              <li>
                Conserva el ZIP completo, sin descomprimirlo ni modificarlo.
              </li>
              <li>
                En este panel, pulsa «Recuperar una copia» y selecciona el
                archivo.
              </li>
              <li>
                Revisa la fecha, los inmuebles y las fotos. Los datos de esos
                inmuebles volverán al estado guardado.
              </li>
              <li>
                Si también quieres reconstruir el catálogo público de esa fecha,
                marca la opción de ocultar publicaciones posteriores. No se
                borran definitivamente.
              </li>
              <li>
                Escribe RESTAURAR y confirma. Las fotos y los datos se
                comprueban antes de completar la recuperación.
              </li>
            </ol>
            <p>
              El diseño y el código de la web se conservan por separado en el
              repositorio del proyecto. El ZIP no cambia la contraseña ni
              recupera cuentas, dominios o configuraciones del proveedor. Si se
              pierde toda la infraestructura, el administrador debe
              reconstruirla primero.
            </p>
          </details>
          <p className="owner-backup-note">
            Recordatorio guardado solo en este navegador. Guarda además una
            copia en Drive o en otro dispositivo privado. Para evitar agotar la
            memoria del teléfono, esta descarga admite hasta 250 MB; una copia
            mayor requiere ayuda del administrador.
          </p>
          {backup && (
            <section
              className="owner-restore-review"
              aria-labelledby="restore-title"
            >
              <h3 id="restore-title">
                <Upload size={20} /> Revisar recuperación
              </h3>
              <p>
                Copia del{" "}
                {new Date(backup.manifest.createdAt).toLocaleString("es-EC")}:{" "}
                <strong>
                  {backup.manifest.properties.length} inmuebles y{" "}
                  {backup.manifest.photos.length} fotografías
                </strong>
                .
              </p>
              <p>
                Se recuperarán los datos de {conflicts} inmuebles que ya están
                en el panel. Las fotos idénticas se reutilizan; nunca se
                sobrescribe una foto existente con contenido diferente.
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={hideOthers}
                  onChange={(event) => setHideOthers(event.target.checked)}
                  disabled={busy}
                />
                <span>
                  Dejar el catálogo público como en la copia: ocultar{" "}
                  {otherCount} publicaciones posteriores. Se conservarán como
                  borradores.
                </span>
              </label>
              <p>
                Si no marcas esa opción, los anuncios posteriores seguirán como
                están. Descarga antes una copia del estado actual si necesitas
                conservar sus cambios.
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(event) => setAccepted(event.target.checked)}
                  disabled={busy}
                />
                <span>
                  Entiendo que los inmuebles de esta copia recuperarán sus datos
                  anteriores.
                </span>
              </label>
              <label className="owner-restore-confirm">
                Escribe RESTAURAR para confirmar
                <input
                  aria-label="Confirmar recuperación"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  autoComplete="off"
                  disabled={busy}
                />
              </label>
              <div className="owner-backup-actions">
                <button
                  type="button"
                  className="button"
                  disabled={busy || !accepted || confirmation !== "RESTAURAR"}
                  onClick={() => void restore()}
                >
                  Confirmar recuperación
                </button>
                <button
                  type="button"
                  className="button button-light"
                  disabled={busy}
                  onClick={() => setBackup(null)}
                >
                  Cancelar recuperación
                </button>
              </div>
            </section>
          )}
        </div>
      )}
      {busy && (
        <p className="owner-feedback" role="status">
          {progress || "Preparando…"} Mantén esta página abierta.
        </p>
      )}
      {message && (
        <p className="owner-feedback" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="owner-feedback error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
