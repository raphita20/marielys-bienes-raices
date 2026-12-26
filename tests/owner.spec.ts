import { expect, test, type Page } from "@playwright/test";

async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}
async function start(page: Page) {
  await page.goto("/admin/vista-previa");
  await expect(
    page.getByRole("heading", { name: "Hola, Marielys." }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Apartamento luminoso · Ejemplo" }),
  ).toBeVisible();
}
async function basicDetails(page: Page, title: string) {
  await page.getByLabel("Título del anuncio").fill(title);
  await page
    .getByLabel("Descripción y condiciones")
    .fill(
      "Apartamento con parqueo, balcón y servicios. Depósito: un mes. Consultar requisitos de alquiler.",
    );
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Dónde está y cuánto cuesta" }),
  ).toBeVisible();
  await page.getByLabel("Ciudad", { exact: true }).fill("Ciudad de prueba");
  await page.getByLabel("Sector / barrio").fill("Sector de prueba");
  await page.getByLabel("Precio mensual").fill("900");
  await page.getByLabel("Habitaciones", { exact: true }).fill("2");
  await page.getByLabel("Baños", { exact: true }).fill("2");
  await page.getByLabel("Superficie en m²").fill("95");
  await noOverflow(page);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Muéstralo con tus mejores fotos" }),
  ).toBeVisible();
}

test("shows a readable private login without granting demo access to real records", async ({
  page,
}) => {
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "Hola, Marielys." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Entrar a mis inmuebles" }),
  ).toBeVisible();
  await expect(page.getByLabel("Tu usuario", { exact: true })).toHaveValue(
    "marielysc",
  );
  await expect(page.getByLabel("Tu usuario", { exact: true })).toHaveAttribute(
    "type",
    "text",
  );
  await expect(page.locator('input[type="email"]')).toHaveCount(0);
  const input = page.getByLabel("Tu contraseña", { exact: true });
  await expect(input).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Mostrar contraseña" }).click();
  await expect(input).toHaveAttribute("type", "text");
  await expect(
    page.getByRole("heading", { name: "Mis inmuebles" }),
  ).toHaveCount(0);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(250, 247, 244)",
  );
  await noOverflow(page);
});

test("lets Marielys search and filter her mobile catalog", async ({
  page,
}, testInfo) => {
  await start(page);
  await page.getByRole("button", { name: "Borradores", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Casa con patio · Ejemplo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Apartamento luminoso · Ejemplo" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Todos", exact: true }).click();
  await page.getByRole("searchbox").fill("luminoso");
  await expect(
    page.getByRole("heading", { name: "Casa con patio · Ejemplo" }),
  ).toHaveCount(0);
  await noOverflow(page);
  await page.screenshot({
    path: testInfo.outputPath("mobile-owner-catalog.png"),
    fullPage: true,
  });
});

test("creates a draft, optimizes phone photos, selects cover and publishes in isolated demo", async ({
  page,
}, testInfo) => {
  const remoteWrites: string[] = [];
  page.on("request", (request) => {
    if (/\/rest\/v1|\/storage\/v1|\/auth\/v1/.test(request.url()))
      remoteWrites.push(request.url());
  });
  await start(page);
  await page
    .getByRole("button", { name: "Agregar inmueble", exact: true })
    .click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Cuéntanos sobre el inmueble" }),
  ).toBeVisible();
  await basicDetails(page, "Mi nuevo inmueble de prueba");
  await page.getByRole("button", { name: "Revisar publicación" }).click();
  await expect(
    page.getByRole("button", { name: "Publicar inmueble", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Anterior", exact: true }).click();
  const image = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 1600;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#e8d4c4";
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Seleccionar fotos de la galería").setInputFiles([
    {
      name: "sala.png",
      mimeType: "image/png",
      buffer: Buffer.from(image, "base64"),
    },
    {
      name: "dormitorio.png",
      mimeType: "image/png",
      buffer: Buffer.from(image, "base64"),
    },
  ]);
  await expect(page.locator(".owner-photo-tile")).toHaveCount(2);
  const cover = page.locator(".owner-photo-tile").nth(1).locator("img");
  const nextCover = await cover.getAttribute("src");
  // The uploaded image is re-encoded and resized, not the full camera original.
  await expect
    .poll(() => cover.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);
  expect(
    await cover.evaluate((el: HTMLImageElement) => el.naturalWidth),
  ).toBeLessThanOrEqual(1920);
  await page
    .getByRole("button", { name: "Elegir como portada", exact: true })
    .click();
  await expect(
    page.locator(".owner-photo-tile").first().locator("img"),
  ).toHaveAttribute("src", nextCover!);
  await noOverflow(page);
  await page.screenshot({
    path: testInfo.outputPath("mobile-owner-photos.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Revisar publicación" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Mi nuevo inmueble de prueba",
      exact: true,
    }),
  ).toBeVisible();
  await noOverflow(page);
  await page
    .getByRole("button", { name: "Publicar inmueble", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Mis inmuebles", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Mi nuevo inmueble de prueba",
      exact: true,
    }),
  ).toBeVisible();
  expect(remoteWrites).toEqual([]);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Apartamento luminoso · Ejemplo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Mi nuevo inmueble de prueba",
      exact: true,
    }),
  ).toHaveCount(0);
});

test("saves a draft without photos and lets her resume later", async ({
  page,
}) => {
  await start(page);
  await page
    .getByRole("button", { name: "Agregar inmueble", exact: true })
    .click();
  await basicDetails(page, "Borrador desde el teléfono");
  await page.getByRole("button", { name: "Guardar borrador y salir" }).click();
  await page.getByRole("button", { name: "Borradores", exact: true }).click();
  const card = page.locator(".owner-property-card").filter({
    has: page.getByRole("heading", { name: "Borrador desde el teléfono" }),
  });
  await card.getByRole("button", { name: "Editar inmueble" }).click();
  await expect(page.getByLabel("Título del anuncio")).toHaveValue(
    "Borrador desde el teléfono",
  );
});

test("keeps the layout readable at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page);
  await noOverflow(page);
  await page
    .getByRole("button", { name: "Agregar inmueble", exact: true })
    .click();
  await noOverflow(page);
  await basicDetails(page, "Apartamento de prueba móvil");
  await noOverflow(page);
  await page.getByRole("button", { name: "Revisar publicación" }).click();
  await noOverflow(page);
});

test("hides, resumes, edits and deletes an announcement with explicit confirmation", async ({
  page,
}) => {
  await start(page);
  const apartment = page.locator(".owner-property-card").filter({
    has: page.getByRole("heading", {
      name: "Apartamento luminoso · Ejemplo",
    }),
  });
  await apartment.locator("summary").click();
  page.once("dialog", (dialog) => dialog.accept());
  await apartment.getByRole("button", { name: "Ocultar anuncio" }).click();
  await page.getByRole("button", { name: "Publicados", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Apartamento luminoso · Ejemplo" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Borradores", exact: true }).click();
  await apartment.getByRole("button", { name: "Editar inmueble" }).click();
  await page
    .getByLabel("Título del anuncio")
    .fill("Apartamento actualizado · Ejemplo");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Revisar publicación" }).click();
  await page
    .getByRole("button", { name: "Publicar inmueble", exact: true })
    .click();
  const updated = page.locator(".owner-property-card").filter({
    has: page.getByRole("heading", {
      name: "Apartamento actualizado · Ejemplo",
    }),
  });
  await expect(updated.getByText("Publicado", { exact: true })).toBeVisible();
  await updated.locator("summary").click();
  page.once("dialog", (dialog) => dialog.accept());
  await updated.getByRole("button", { name: "Eliminar inmueble" }).click();
  await expect(updated).toHaveCount(0);
});

test("rejects unsupported files without losing the draft", async ({ page }) => {
  await start(page);
  await page
    .getByRole("button", { name: "Agregar inmueble", exact: true })
    .click();
  await basicDetails(page, "Borrador protegido");
  await page.getByLabel("Seleccionar fotos de la galería").setInputFiles({
    name: "documento.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("No es una imagen"),
  });
  await expect(page.locator(".owner-editor").getByRole("alert")).toContainText(
    "Selecciona fotografías",
  );
  await expect(page.locator(".owner-photo-tile")).toHaveCount(0);
  await page.getByRole("button", { name: "Guardar borrador y salir" }).click();
  await expect(
    page.getByRole("heading", { name: "Borrador protegido", exact: true }),
  ).toBeVisible();
});

test("also adapts the workspace and login to tablet and desktop widths", async ({
  page,
}) => {
  for (const width of [768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await start(page);
    await noOverflow(page);
    await page.goto("/admin");
    await expect(
      page.getByRole("button", { name: "Entrar a mis inmuebles" }),
    ).toBeVisible();
    await noOverflow(page);
  }
});
