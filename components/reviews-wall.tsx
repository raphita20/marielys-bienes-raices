"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquareQuote, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { configured, getSupabase } from "@/lib/supabase";
import { reviewExamples } from "@/lib/review-examples";

type Review = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  created_at: string;
};
const pageSize = 12;
const examples: Review[] = reviewExamples.map(([name, rating, comment], i) => ({
  id: `example-${i}`,
  name,
  rating,
  comment,
  created_at: "2026-12-27T12:00:00Z",
}));

export function ReviewsWall({
  admin = false,
  preview = false,
}: {
  admin?: boolean;
  preview?: boolean;
}) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [consent, setConsent] = useState(false);
  const [trap, setTrap] = useState("");
  const [cursor, setCursor] = useState<{
    created_at: string;
    id: string;
  } | null>(null);
  const submitting = useRef(false);

  async function load(more = false) {
    setLoading(true);
    setError("");
    try {
      if (preview) {
        setReviews(examples);
        setHasMore(false);
        return;
      }
      if (!configured) {
        setReviews([]);
        return;
      }
      let query = getSupabase()
        .from("client_reviews")
        .select("id,name,rating,comment,created_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(pageSize + 1);
      if (more && cursor)
        query = query.or(
          `created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`,
        );
      const { data, error: failure } = await query;
      if (failure) throw failure;
      const rows = (data ?? []).slice(0, pageSize) as Review[];
      setHasMore((data?.length ?? 0) > pageSize);
      if (rows.length) setCursor(rows[rows.length - 1]);
      setReviews((previous) =>
        more
          ? [
              ...previous,
              ...rows.filter((row) => !previous.some((p) => p.id === row.id)),
            ]
          : rows,
      );
    } catch {
      setError("No pudimos cargar las opiniones. Vuelve a intentarlo.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, [preview]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting.current || !consent || rating < 1 || !configured || trap)
      return;
    submitting.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: failure } = await getSupabase().rpc(
        "submit_client_review",
        {
          reviewer_name: name.trim(),
          stars: rating,
          review_text: comment.trim(),
        },
      );
      if (failure) {
        const known = /muchos envíos|ya fue publicada|Revisa el nombre/.test(
          failure.message,
        );
        throw new Error(
          known
            ? failure.message
            : "No pudimos publicar tu opinión. Espera un momento y vuelve a intentarlo.",
        );
      }
      setName("");
      setRating(0);
      setComment("");
      setConsent(false);
      setMessage(
        "Gracias por compartir tu experiencia. Tu opinión ya está publicada.",
      );
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No pudimos confirmar el envío. Revisa el muro antes de intentarlo otra vez.",
      );
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  }

  async function remove(review: Review) {
    if (
      busy ||
      !window.confirm(
        `¿Eliminar la opinión de ${review.name}? No se puede deshacer.`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      if (!preview) {
        const { data, error: failure } = await getSupabase()
          .from("client_reviews")
          .delete()
          .eq("id", review.id)
          .select("id");
        if (failure || !data?.length) throw new Error("delete failed");
      }
      setReviews((previous) => previous.filter((row) => row.id !== review.id));
      setMessage(
        preview
          ? "Ejemplo eliminado solo de esta demostración."
          : "Opinión eliminada.",
      );
    } catch {
      setError(
        "No pudimos eliminar la opinión. Revisa tu sesión y vuelve a intentarlo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id={admin ? "opiniones-admin" : "opiniones"}
      className={`reviews-section ${admin ? "reviews-admin" : "container section"}`}
      aria-labelledby={admin ? "reviews-admin-title" : "reviews-title"}
    >
      <div className="section-heading">
        <div>
          <span className="eyebrow">
            <MessageSquareQuote size={18} /> EXPERIENCIAS COMPARTIDAS
          </span>
          <h2 id={admin ? "reviews-admin-title" : "reviews-title"}>
            {admin ? (
              "Opiniones de clientes"
            ) : (
              <>
                Tu experiencia <em>también cuenta.</em>
              </>
            )}
          </h2>
          <p className="reviews-intro">
            {admin
              ? "Puedes leer y eliminar opiniones. No se pueden editar nombres, comentarios ni estrellas."
              : "Un espacio para contar cómo fue tu experiencia con Marielys. Opiniones publicadas por sus visitantes, sin verificación de contratación."}
          </p>
        </div>
      </div>
      {preview && (
        <p className="review-example-notice">
          DEMOSTRACIÓN · Estos 13 textos y nombres son ficticios. No son
          testimonios de clientes ni se publican en el muro real.
        </p>
      )}
      {!admin && (
        <form className="review-form" onSubmit={submit}>
          <div className="review-form-heading">
            <span className="round-icon">
              <Star size={22} />
            </span>
            <div>
              <h3>¿Cómo te sentiste con la atención?</h3>
              <p>Cuéntalo con tus palabras. No pedimos correo ni teléfono.</p>
            </div>
          </div>
          <div className="review-form-grid">
            <label>
              Tu nombre
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={60}
                required
                autoComplete="name"
                disabled={busy}
                placeholder="Nombre con el que deseas aparecer"
              />
            </label>
            <fieldset disabled={busy}>
              <legend>Tu valoración</legend>
              <div className="review-star-picker">
                {[1, 2, 3, 4, 5].map((value) => (
                  <label
                    key={value}
                    className={value <= rating ? "selected" : ""}
                  >
                    <input
                      type="radio"
                      name="satisfaction"
                      value={value}
                      checked={rating === value}
                      onChange={() => setRating(value)}
                      required
                      aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
                    />
                    <Star
                      size={29}
                      fill={value <= rating ? "currentColor" : "none"}
                    />
                  </label>
                ))}
                <span>{rating ? `${rating} de 5` : "Elige de 1 a 5"}</span>
              </div>
            </fieldset>
          </div>
          <label>
            Tu comentario
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              minLength={10}
              maxLength={350}
              rows={4}
              required
              disabled={busy}
              placeholder="¿Qué valoraste de la atención o qué podríamos mejorar?"
            />
            <span className="review-character-count">
              {comment.length}/350 caracteres
            </span>
          </label>
          <label className="review-trap" aria-hidden="true">
            Deja este campo vacío
            <input
              tabIndex={-1}
              autoComplete="off"
              value={trap}
              onChange={(e) => setTrap(e.target.value)}
            />
          </label>
          <label className="review-consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              required
              disabled={busy}
            />
            <span>
              Acepto que mi nombre, estrellas y comentario sean públicos, según
              la <Link href="/privacidad">política de privacidad</Link>. No
              incluiré teléfonos, direcciones privadas ni información de otras
              personas.
            </span>
          </label>
          <button
            className="button"
            type="submit"
            disabled={busy || !configured}
          >
            {busy ? "Publicando…" : "Publicar mi opinión"}
          </button>
          <p className="review-note">
            Comparte una experiencia real y respetuosa. Para solicitar la
            retirada de tu opinión, contacta con Marielys. Los envíos repetidos
            se limitan.
          </p>
        </form>
      )}
      {message && (
        <p role="status" className="review-feedback">
          {message}
        </p>
      )}
      {error && (
        <div className="review-feedback" role="alert">
          {error}{" "}
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading || busy}
          >
            Actualizar opiniones
          </button>
        </div>
      )}
      {!loading && !error && reviews.length === 0 && (
        <div className="reviews-empty">
          <MessageSquareQuote size={30} />
          <h3>Aquí comienza una nueva conversación.</h3>
          <p>
            {admin
              ? "Todavía no hay opiniones publicadas."
              : "Aún no hay opiniones. Si ya recibiste atención, puedes compartir la primera."}
          </p>
        </div>
      )}
      <div className="reviews-grid">
        {reviews.map((review) => (
          <article className="review-card" key={review.id}>
            <div className="review-person">
              <span className="review-avatar" aria-hidden="true">
                {review.name.trim().slice(0, 1).toLocaleUpperCase("es")}
              </span>
              <div>
                <h3>{review.name}</h3>
                <small>
                  {preview
                    ? "Ejemplo ficticio"
                    : new Date(review.created_at).toLocaleDateString("es-EC", {
                        month: "short",
                        year: "numeric",
                      })}
                </small>
              </div>
            </div>
            <div
              className="review-stars"
              role="img"
              aria-label={`${review.rating} de 5 estrellas`}
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <Star
                  key={value}
                  size={18}
                  fill={value <= review.rating ? "currentColor" : "none"}
                  className={value <= review.rating ? "" : "empty"}
                />
              ))}
            </div>
            <p>{review.comment}</p>
            {admin && (
              <button
                type="button"
                className="button button-light"
                disabled={busy}
                onClick={() => void remove(review)}
              >
                <Trash2 size={16} /> Eliminar opinión de {review.name}
              </button>
            )}
          </article>
        ))}
      </div>
      {loading && <p role="status">Cargando opiniones…</p>}
      {hasMore && (
        <button
          type="button"
          className="button button-light"
          onClick={() => void load(true)}
          disabled={loading || busy}
        >
          Ver más opiniones
        </button>
      )}
    </section>
  );
}
