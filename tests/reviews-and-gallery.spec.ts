import { expect, test } from "@playwright/test";

const backend = "https://alvjeyewgvsvjciypvdq.supabase.co";
const sample = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Visitante de prueba",
  rating: 4,
  comment: "La atención fue clara y pudimos revisar las opciones con calma.",
  created_at: "2026-12-27T12:00:00Z",
};

test("blank private username and consistent public branding", async ({
  page,
}) => {
  await page.goto("/admin");
  await expect(page.getByLabel("Tu usuario", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Tu usuario", { exact: true })).toHaveAttribute(
    "placeholder",
    "Escribe tu usuario",
  );
  for (const path of ["/", "/admin", "/privacidad", "/ventas", "/alquileres"]) {
    await page.goto(path);
    await expect(page.locator("body")).not.toContainText(
      /Bienes\s+(?:y|&)\s+Raíces/i,
    );
    expect(await page.title()).not.toMatch(/Bienes\s+(?:y|&)\s+Raíces/i);
    await expect(page.locator("body")).toContainText(/Bienes Raíces/i);
  }
});

test("card arrows change photos without opening a listing", async ({
  page,
}, testInfo) => {
  await page.goto("/alquileres");
  const card = page
    .locator(".property-card")
    .filter({
      has: page.getByRole("button", { name: "Foto siguiente", exact: true }),
    })
    .first();
  await expect(card).toBeVisible();
  const nextArrow = card.getByRole("button", { name: "Foto siguiente" });
  await expect(nextArrow).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(nextArrow).toHaveCSS("border-top-width", "0px");
  await expect(nextArrow).toHaveCSS("width", "44px");
  await expect(nextArrow.locator("svg")).toHaveAttribute("stroke-width", "1.5");
  await card.scrollIntoViewIfNeeded();
  const image = card.locator(".property-image img");
  const first = await image.getAttribute("src");
  const count = card.locator(".card-photo-count");
  const total = Number((await count.innerText()).split("/")[1]);
  const url = page.url();
  await card.getByRole("button", { name: "Foto siguiente" }).click();
  await expect(count).toHaveText(`2/${total}`);
  await expect
    .poll(() =>
      image.evaluate(
        (element: HTMLImageElement) =>
          element.complete && element.naturalWidth > 0,
      ),
    )
    .toBe(true);
  expect(await image.getAttribute("src")).not.toBe(first);
  expect(page.url()).toBe(url);
  await card.getByRole("button", { name: "Foto anterior" }).click();
  await expect(count).toHaveText(`1/${total}`);
  await card.getByRole("button", { name: "Foto anterior" }).click();
  await expect(count).toHaveText(`${total}/${total}`);
  expect(page.url()).toBe(url);
  await card.screenshot({ path: testInfo.outputPath("card-gallery.png") });
  await card.locator(".property-body").click();
  await expect(page).toHaveURL(/\/inmuebles\//);
});

test("gallery keeps the visible photo and counter together during a slow load", async ({
  page,
}) => {
  let hold = false;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    "**/storage/v1/object/public/property-photos/**",
    async (route) => {
      const delayed = hold;
      if (delayed) await gate;
      await route.fulfill({
        contentType: "image/svg+xml",
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="${delayed ? "#2457cc" : "#cd3848"}"/></svg>`,
      });
    },
  );
  await page.goto("/alquileres");
  const card = page
    .locator(".property-card")
    .filter({
      has: page.getByRole("button", { name: "Foto siguiente", exact: true }),
    })
    .first();
  await card.scrollIntoViewIfNeeded();
  const current = card.locator(".card-photo-current");
  await expect
    .poll(() =>
      current.evaluate(
        (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
      ),
    )
    .toBe(true);
  // Sample only image pixels, excluding the overlaid arrows/loading message.
  const pixels = async () => {
    const bounds = (await current.boundingBox())!;
    return page.screenshot({
      clip: {
        x: bounds.x + bounds.width / 2 - 5,
        y: bounds.y + bounds.height / 2 - 5,
        width: 10,
        height: 10,
      },
    });
  };
  const before = await pixels();
  const count = card.locator(".card-photo-count");
  const firstCount = await count.innerText();
  const firstSrc = await current.getAttribute("src");
  const url = page.url();
  hold = true;
  await card.getByRole("button", { name: "Foto siguiente" }).click();
  await expect(card.getByRole("status")).toHaveText("Cargando foto…");
  await expect(count).toHaveText(firstCount);
  await expect(current).toHaveAttribute("src", firstSrc!);
  await expect(
    card.getByRole("button", { name: "Foto siguiente" }),
  ).toBeDisabled();
  await expect(card.locator(".card-photo-pending")).toHaveAttribute(
    "loading",
    "eager",
  );
  const targetSrc = await card
    .locator(".card-photo-pending")
    .getAttribute("src");
  expect((await pixels()).equals(before)).toBe(true);
  hold = false;
  release();
  await expect(count).toHaveText(`2/${firstCount.split("/")[1]}`);
  await expect(current).toHaveAttribute("src", targetSrc!);
  await expect
    .poll(() =>
      current.evaluate(
        (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
      ),
    )
    .toBe(true);
  expect((await pixels()).equals(before)).toBe(false);
  await expect(
    card.getByRole("button", { name: "Foto siguiente" }),
  ).toBeEnabled();
  await expect(card.locator(".card-photo-pending")).toHaveCount(0);
  expect(page.url()).toBe(url);
});

test("failed gallery photos do not advance the counter and can be retried", async ({
  page,
}) => {
  let fail = false;
  await page.route("**/storage/v1/object/public/property-photos/**", (route) =>
    fail
      ? route.abort()
      : route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#2457cc"/></svg>',
        }),
  );
  await page.goto("/alquileres");
  const card = page
    .locator(".property-card")
    .filter({
      has: page.getByRole("button", { name: "Foto siguiente", exact: true }),
    })
    .first();
  await card.scrollIntoViewIfNeeded();
  const count = card.locator(".card-photo-count");
  const firstCount = await count.innerText();
  const firstSrc = await card
    .locator(".card-photo-current")
    .getAttribute("src");
  fail = true;
  await card.getByRole("button", { name: "Foto siguiente" }).click();
  await expect(card.getByRole("status")).toContainText(
    "No se pudo cargar la foto",
  );
  await expect(count).toHaveText(firstCount);
  await expect(card.locator(".card-photo-current")).toHaveAttribute(
    "src",
    firstSrc!,
  );
  await expect(
    card.getByRole("button", { name: "Foto siguiente" }),
  ).toBeEnabled();
  fail = false;
  await card.getByRole("button", { name: "Foto siguiente" }).click();
  await expect(count).toHaveText(`2/${firstCount.split("/")[1]}`);
  await expect(card.getByRole("status")).toHaveCount(0);
});

test("public reviews require consent and send only name, stars and comment; no real writes", async ({
  page,
  context,
}, testInfo) => {
  const submissions: Record<string, unknown>[] = [];
  let submitted = false;
  await context.route(`${backend}/rest/v1/client_reviews*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(submitted ? [sample] : []),
    }),
  );
  await context.route(
    `${backend}/rest/v1/rpc/submit_client_review`,
    (route) => {
      submissions.push(route.request().postDataJSON());
      submitted = true;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(sample.id),
      });
    },
  );
  await page.goto("/");
  const wall = page.getByRole("region", {
    name: "Tu experiencia también cuenta.",
  });
  await expect(wall).toContainText("Aún no hay opiniones");
  await expect(wall.locator("textarea")).toHaveAttribute("maxlength", "200");
  await expect(wall).toContainText("0/200 caracteres");
  await wall
    .getByLabel("Tu nombre", { exact: true })
    .fill("Visitante de prueba");
  await wall.getByRole("radio", { name: "4 estrellas", exact: true }).check();
  await wall.getByLabel("Tu comentario", { exact: false }).fill(sample.comment);
  await wall.getByRole("button", { name: "Publicar mi opinión" }).click();
  expect(submissions).toHaveLength(0);
  await wall.getByRole("checkbox").check();
  await wall.getByRole("button", { name: "Publicar mi opinión" }).click();
  await expect(wall).toContainText("Tu opinión ya está publicada");
  expect(submissions).toEqual([
    { reviewer_name: sample.name, stars: 4, review_text: sample.comment },
  ]);
  await expect(wall.getByRole("heading", { name: sample.name })).toBeVisible();
  await expect(wall.locator(".review-card small")).toHaveCount(0);
  await expect(wall.locator(".review-card")).not.toContainText("2026");
  await expect(wall.locator(".review-card")).not.toContainText("dic");
  await expect(
    wall.locator('input[type="email"], input[type="tel"]'),
  ).toHaveCount(0);
  await expect(wall).not.toContainText("Ana Pérez");
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await wall.screenshot({
      path: testInfo.outputPath(`reviews-${width}.png`),
    });
  }
});

test("admin preview has 13 labeled examples and delete-only controls", async ({
  page,
  context,
}) => {
  const writes: string[] = [];
  await context.route(`${backend}/**`, (route) => {
    writes.push(route.request().url());
    return route.abort();
  });
  await page.goto("/admin/vista-previa");
  const wall = page.getByRole("region", {
    name: "Opiniones de clientes",
    exact: true,
  });
  await expect(wall.locator(".review-card")).toHaveCount(13);
  await expect(wall).toContainText("textos y nombres son ficticios");
  await expect(wall.locator("form, textarea, input")).toHaveCount(0);
  page.once("dialog", (dialog) => dialog.accept());
  await wall
    .getByRole("button", { name: "Eliminar opinión de Ana Pérez", exact: true })
    .click();
  await expect(wall.locator(".review-card")).toHaveCount(12);
  expect(writes).toEqual([]);
});
