// Loaded ONLY by playwright.sales.config.ts. All records are synthetic, in memory.
// It never creates or changes a real Supabase record.
if (process.env.MARIELYS_SALES_FIXTURE !== "yes")
  throw new Error("Sales fixture must only run in its isolated test server.");
const fixtures = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    title: "Terreno",
    description: "Terreno ficticio de prueba; no es una publicación real.",
    city: "Portoviejo",
    neighborhood: "Sector de prueba",
    type: "Terreno",
    operation: "Venta",
    price: 45000,
    currency: "USD",
    bedrooms: 0,
    bathrooms: 0,
    area: 500,
    status: "Disponible",
    published: true,
    photos: ["fixture-sale.png"],
    created_at: "2026-12-26T00:00:00Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    title: "Casa de prueba",
    description:
      "Casa ficticia para comprobar alquileres en un servidor aislado.",
    city: "Portoviejo",
    neighborhood: "Sector de prueba",
    type: "Casa",
    operation: "Alquiler",
    price: 500,
    currency: "USD",
    bedrooms: 2,
    bathrooms: 1,
    area: 90,
    status: "Disponible",
    published: true,
    photos: ["fixture-rental.png"],
    created_at: "2026-12-26T00:00:00Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    title: "Borrador privado de prueba",
    description: "No debe aparecer en los resultados públicos.",
    city: "Portoviejo",
    neighborhood: "",
    type: "Terreno",
    operation: "Venta",
    price: 30000,
    currency: "USD",
    bedrooms: 0,
    bathrooms: 0,
    area: 300,
    status: "Disponible",
    published: false,
    photos: [],
    created_at: "2026-12-26T00:00:00Z",
  },
];
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(
    typeof input === "string" || input instanceof URL ? input : input.url,
  );
  if (url.hostname !== "alvjeyewgvsvjciypvdq.supabase.co")
    return originalFetch(input, init);
  const method =
    init?.method ||
    (typeof input === "object" && "method" in input ? input.method : "GET");
  if (method !== "GET")
    throw new Error("Fixture server forbids remote writes.");
  if (url.pathname === "/rest/v1/properties") {
    const rows = fixtures.filter((p) => {
      for (const key of ["id", "operation", "published"]) {
        const value = url.searchParams.get(key);
        if (value?.startsWith("eq.") && String(p[key]) !== value.slice(3))
          return false;
      }
      return true;
    });
    const headers = new Headers(init?.headers);
    return Response.json(
      headers.get("accept")?.includes("object+json") ? (rows[0] ?? null) : rows,
    );
  }
  if (url.pathname.startsWith("/storage/v1/object/public/property-photos/"))
    return new Response(
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN1cAAAAASUVORK5CYII=",
        "base64",
      ),
      { headers: { "content-type": "image/png" } },
    );
  throw new Error(
    `Unexpected Supabase request in isolated fixture: ${url.pathname}`,
  );
};
