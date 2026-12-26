import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Marielys Carvajal, inicio">
      <span className="monogram" aria-hidden="true">
        M<span />C
      </span>
      <span className="brand-copy">
        MARIELYS CARVAJAL<small>BIENES & RAÍCES</small>
      </span>
    </Link>
  );
}
