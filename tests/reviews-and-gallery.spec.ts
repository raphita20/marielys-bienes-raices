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
