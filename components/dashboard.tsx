"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  House,
  LockKeyhole,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { Brand } from "./brand";
import { OwnerWorkspace } from "./owner-workspace";
import { configured, getSupabase } from "@/lib/supabase";
import { createOwnerStore } from "@/lib/owner-store";
import { ownerAuthIdentifier } from "@/lib/owner-identity.mjs";
import "./owner.css";
import {
  LOGIN_LIMIT_KEY,
  LOGIN_LIMIT_EVENT,
  readLoginLimit,
  recordLoginFailure,
  clearLoginFailures,
  loginLimitStorage,
} from "@/lib/browser-login-limit.mjs";

const db = configured ? getSupabase() : null;
const store = configured ? createOwnerStore() : null;

export function Dashboard() {
  const [ready, setReady] = useState(!configured);
  const [authorized, setAuthorized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(0);
  const submitting = useRef(false);
  const handledLock = useRef(0);
  const locked = lockedUntil > now;

  useEffect(() => {
    async function synchronize() {
      const clock = Date.now();
      const limit = readLoginLimit(loginLimitStorage(), clock);
      setNow(clock);
      setLockedUntil(limit.lockedUntil);
      if (limit.lockedUntil > clock) {
        setAuthorized(false);
        setPassword("");
        if (db && handledLock.current !== limit.lockedUntil) {
          handledLock.current = limit.lockedUntil;
          // Global refresh-token revocation requires an existing valid session.
          const { data } = await db.auth.getSession();
          if (data.session)
            await db.auth.signOut({ scope: "global" }).catch(() => {});
          await db.auth.signOut({ scope: "local" }).catch(() => {});
        }
      }
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === LOGIN_LIMIT_KEY || event.key === null)
        void synchronize();
    };
    const onLocal = () => void synchronize();
    void synchronize();
    window.addEventListener("storage", onStorage);
    window.addEventListener(LOGIN_LIMIT_EVENT, onLocal);
    const timer = window.setInterval(onLocal, 1000);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(LOGIN_LIMIT_EVENT, onLocal);
    };
  }, []);

  useEffect(() => {
    if (!db) return;
    let active = true;
    async function initialize() {
      try {
        const {
          data: { session },
          error,
        } = await db!.auth.getSession();
        if (error) throw error;
        if (session) {
          if (readLoginLimit(loginLimitStorage()).lockedUntil > Date.now())
            return;
          const { data, error: ownerError } = await db!.rpc("is_site_owner");
          if (ownerError) throw ownerError;
          if (
            active &&
            readLoginLimit(loginLimitStorage()).lockedUntil <= Date.now()
          )
            setAuthorized(Boolean(data));
          if (!data) await db!.auth.signOut();
        }
      } catch {
        if (active)
          setMessage(
            "No pudimos verificar la sesión. Intenta ingresar nuevamente.",
          );
      } finally {
        if (active) setReady(true);
      }
    }
    void initialize();
    const { data: listener } = db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && active) {
        setAuthorized(false);
        setPassword("");
      }
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    if (!db || submitting.current) return;
    const limit = readLoginLimit(loginLimitStorage());
    if (limit.lockedUntil > Date.now()) {
      setLockedUntil(limit.lockedUntil);
      setNow(Date.now());
      return;
    }
    submitting.current = true;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await db.auth.signInWithPassword({
        email: ownerAuthIdentifier(username),
        password,
      });
      if (error) {
        if (error.code === "invalid_credentials") {
          const failure = recordLoginFailure(loginLimitStorage());
          window.dispatchEvent(new Event(LOGIN_LIMIT_EVENT));
          if (failure.lockedUntil > Date.now()) {
            setLockedUntil(failure.lockedUntil);
            setNow(Date.now());
            setPassword("");
            setMessage("");
          } else
            setMessage(
              `Usuario o contraseña incorrectos. Te ${3 - failure.failures === 1 ? "queda 1 intento" : `quedan ${3 - failure.failures} intentos`} antes de una pausa de 15 minutos en este navegador.`,
            );
          return;
        }
        setMessage(
          "No pudimos ingresar. Espera un momento y vuelve a intentarlo. Los problemas de conexión no cuentan como contraseña incorrecta.",
        );
        return;
      }
      const { data, error: ownerError } = await db.rpc("is_site_owner");
      if (ownerError || !data) {
        await db.auth.signOut();
        setMessage(
          "Esta cuenta no tiene acceso al panel. Contacta al administrador de la página.",
        );
        return;
      }
      setPassword("");
      if (readLoginLimit(loginLimitStorage()).lockedUntil > Date.now()) {
        await db.auth.signOut({ scope: "global" });
        window.dispatchEvent(new Event(LOGIN_LIMIT_EVENT));
        return;
      }
      clearLoginFailures(loginLimitStorage());
      window.dispatchEvent(new Event(LOGIN_LIMIT_EVENT));
      setUsername("");
      setAuthorized(true);
    } catch {
      setMessage(
        "No pudimos conectar. Revisa tu conexión e inténtalo otra vez.",
      );
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  }
  async function logout() {
    if (!window.confirm("¿Quieres cerrar tu sesión?")) return;
    setBusy(true);
    try {
      const { error } = await db!.auth.signOut();
      if (error) throw error;
      setAuthorized(false);
      setUsername("");
      setPassword("");
      setMessage("");
    } catch {
      setMessage("No pudimos cerrar la sesión. Inténtalo nuevamente.");
    } finally {
      setBusy(false);
    }
  }

  if (authorized && store)
    return (
      <OwnerWorkspace
        store={store}
        onLogout={logout}
        logoutBusy={busy}
        sessionMessage={message}
      />
    );

  return (
    <div className="owner-login-page">
      <header className="owner-login-header">
        <Brand />
        <Link href="/" className="text-link">
          <ArrowLeft size={17} /> Volver al sitio
        </Link>
      </header>
      <main className="owner-login-layout">
        <aside className="owner-login-intro">
          <span className="eyebrow">TU ESPACIO, A TU MANERA</span>
          <h2>
            Tu catálogo.
            <br />
            En tus manos.
          </h2>
          <p>
            Publicar tu próximo inmueble puede ser tan sencillo como compartir
            una foto.
          </p>
          <ul>
            <li>
              <House size={21} /> Todos tus inmuebles en un solo lugar.
            </li>
            <li>
              <ShieldCheck size={21} /> Un espacio privado, solo para ti.
            </li>
            <li>
              <LockKeyhole size={21} /> Accede desde tu teléfono o computadora.
            </li>
          </ul>
          <span className="owner-signature">
            Marielys Carvajal <small>BIENES RAÍCES</small>
          </span>
        </aside>
        <section className="owner-login-panel" aria-labelledby="login-title">
          <span className="owner-welcome-icon">
            <House size={29} />
          </span>
          <span className="eyebrow">BIENVENIDA A TU ESPACIO</span>
          <h1 id="login-title">Hola, Marielys.</h1>
          <p>
            Ingresa para administrar tus inmuebles.
            <br />
            Nos encargamos de que sea sencillo.
          </p>
          {!ready ? (
            <p role="status">Verificando tu sesión…</p>
          ) : (
            <form onSubmit={login} className="owner-login-form">
              <label className="form-field">
                Tu usuario
                <input
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="Escribe tu usuario"
                  minLength={3}
                  maxLength={32}
                  pattern="[a-zA-Z][a-zA-Z0-9_]{2,31}"
                  title="De 3 a 32 caracteres: letras, números o guion bajo, comenzando con una letra."
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={busy || !configured || locked}
                />
              </label>
              <label className="form-field">
                Tu contraseña
                <span className="owner-password">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Escribe tu contraseña"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={busy || !configured || locked}
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                    }
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </span>
              </label>
              {message && (
                <p role="alert" className="notice">
                  {message}
                </p>
              )}
              {locked && (
                <p className="notice" role="alert">
                  Se alcanzaron 3 intentos fallidos. El acceso está en pausa en
                  este navegador. Podrás volver a intentar en{" "}
                  {Math.floor(Math.ceil((lockedUntil - now) / 1000) / 60)}:
                  {String(Math.ceil((lockedUntil - now) / 1000) % 60).padStart(
                    2,
                    "0",
                  )}
                  .
                </p>
              )}
              {!configured && (
                <div className="owner-setup-note" role="status">
                  <LockKeyhole size={19} />
                  <span>
                    Estamos preparando tu acceso. La conexión con Supabase y la
                    cuenta de Marielys todavía deben configurarse.
                  </span>
                </div>
              )}
              <button
                className="button owner-login-submit"
                type="submit"
                disabled={busy || !configured || locked}
              >
                {busy ? "Ingresando…" : "Entrar a mis inmuebles"}
                <ArrowRight size={20} />
              </button>
              <p className="owner-login-help">
                Tras 3 intentos fallidos, este navegador espera 15 minutos. La
                pausa se aplica únicamente a este navegador.
              </p>
              <p className="owner-login-help">
                ¿No puedes ingresar? Contacta al administrador de la página para
                recuperar tu acceso.
              </p>
            </form>
          )}
          <div className="owner-login-private">
            <ShieldCheck size={17} /> Acceso exclusivo de la propietaria
          </div>
          {!configured && (
            <Link
              href="/admin/vista-previa"
              className="text-link owner-preview-link"
            >
              Conocer el panel de demostración <ArrowRight size={17} />
            </Link>
          )}
        </section>
      </main>
      <footer className="owner-login-footer">
        Hecho para administrar con calma, desde donde estés.
      </footer>
    </div>
  );
}
