import { expect, test } from "@playwright/test";

test("sale and rental sections are separate and mobile-friendly", async ({
  page,
}, testInfo) => {
  await page.goto("/ventas");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Inmuebles en venta",
  );
  await expect(
    page.locator(".operation-tabs a[aria-current='page']"),
  ).toHaveText("Ventas");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://marielys-bienes-raices.vercel.app/ventas",
  );
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page
    .locator(".operation-tabs")
    .getByRole("link", { name: "Alquileres" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Inmuebles en alquiler",
  );
  expect(await page.locator(".property-card").count()).toBeGreaterThan(0);
  await expect(
    page.locator(".property-card").first().locator(".property-price"),
  ).toContainText("/ mes");
  await page.setViewportSize({ width: 390, height: 900 });
  await page
    .locator("#propietarios")
    .screenshot({ path: testInfo.outputPath("owner-inquiry.png") });
});

test("owner can save and reopen a land sale with a total price and sold status", async ({
  page,
}) => {
  await page.goto("/admin/vista-previa");
  await page
    .getByRole("button", { name: "Agregar inmueble", exact: true })
    .click();
  await page.getByRole("radio", { name: /Vender/ }).check();
  await page
    .getByRole("combobox", { name: "Tipo de inmueble", exact: true })
    .selectOption("Terreno");
  await page
    .getByLabel("Título del anuncio")
    .fill("Terreno de venta de prueba");
  await page
    .getByLabel("Descripción y condiciones")
    .fill("Terreno ficticio para comprobar la publicación en venta.");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByLabel("Ciudad", { exact: true }).fill("Portoviejo");
  await page.getByLabel("Precio de venta", { exact: true }).fill("45000");
  await page.getByLabel("Superficie en m²").fill("500");
  await expect(page.getByLabel("Habitaciones", { exact: true })).toHaveCount(0);
  await expect(
    page
      .getByRole("combobox", { name: "Disponibilidad", exact: true })
      .locator("option"),
  ).toHaveText(["Disponible", "Reservado", "Vendido"]);
  await page
    .getByRole("combobox", { name: "Disponibilidad", exact: true })
    .selectOption("Vendido");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Guardar borrador y salir" }).click();
  await page.getByRole("button", { name: "Ventas", exact: true }).click();
  const card = page
    .locator(".owner-property-card")
    .filter({ hasText: "Terreno de venta de prueba" });
  await expect(card).toContainText("Venta");
  await expect(card).toContainText("Vendido");
  await expect(card.locator(".owner-card-price")).not.toContainText("/ mes");
  await card.getByRole("button", { name: "Editar inmueble" }).click();
  await expect(page.getByRole("radio", { name: /Vender/ })).toBeChecked();
  await page.getByRole("radio", { name: /Alquilar/ }).check();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByLabel("Precio mensual", { exact: true })).toHaveValue(
    "45000",
  );
  await expect(
    page.getByRole("combobox", { name: "Disponibilidad", exact: true }),
  ).toHaveValue("Disponible");
});

test("inquiry requires consent and only opens a prepared WhatsApp message", async ({
  page,
  context,
}) => {
  let openedUrl = "";
  await context.route("https://wa.me/**", async (route) => {
    openedUrl = route.request().url();
    await route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "WhatsApp intercepted for test; nothing sent.",
    });
  });
  await page.goto("/");
  const form = page.getByRole("form", {
    name: "Vender o alquilar con Marielys",
  });
  await expect(
    form.locator('input[name="landArea"], input[name="builtArea"]'),
  ).toHaveCount(0);
  await form.getByLabel("Tu nombre").fill("Persona de prueba");
  await form.getByLabel("Teléfono / WhatsApp").fill("+593 98 123 4567");
  await form.getByLabel("Tipo de propiedad").selectOption("Terreno");
  await form.getByLabel("Ciudad y sector").fill("Portoviejo, sector de prueba");
  await form.getByLabel("Precio estimado").fill("45000");
  const consent = form.getByRole("checkbox");
  await expect(consent).not.toBeChecked();
  await form.getByRole("button", { name: "Enviar por WhatsApp" }).click();
  expect(openedUrl).toBe("");
  await consent.check();
  await form.getByRole("button", { name: "Enviar por WhatsApp" }).click();
  await expect.poll(() => openedUrl).toContain("https://wa.me/593986902559");
  const message = new URL(openedUrl).searchParams.get("text")!;
  expect(message).toContain("vender mi propiedad");
  expect(message).toContain("Tipo de propiedad: Terreno");
  expect(message).toContain("45000");
  expect(message).toContain("autorizo el tratamiento");
  expect(message).not.toContain("/ mes");
  await expect(form.getByRole("status")).toContainText(
    "Aún debes enviarlo en WhatsApp",
  );
  expect(page.url()).not.toContain("Persona");
  expect(
    await page.evaluate(() =>
      Object.values(localStorage).some((value) =>
        value.includes("Persona de prueba"),
      ),
    ),
  ).toBe(false);
  await consent.uncheck();
  await expect(form.getByRole("status")).toHaveCount(0);
});

test("privacy describes Marielys and actual practices, not the example business", async ({
  page,
}) => {
  await page.goto("/privacidad");
  const text = await page.locator("main").innerText();
  expect(text).toContain("Marielys Carvajal");
  expect(text).toContain("Portoviejo, Manabí, Ecuador");
  expect(text).toContain("Superintendencia de Protección de Datos Personales");
  expect(text).toContain(
    "se rige por la Ley Orgánica de Protección de Datos Personales",
  );
  expect(text).not.toMatch(
    /puedes acudir|plazos legales|garantías legales|obligación legal/,
  );
  await expect(
    page.locator('a[href="https://servicios.spdp.gob.ec/solicitud"]'),
  ).toBeVisible();
  expect(text).toContain("No utilizamos cookies publicitarias");
  expect(text).not.toMatch(
    /Supabase|Vercel|Unsplash|Google Analytics|píxeles de Meta|almacenamiento local|autenticación/,
  );
  expect(text).not.toMatch(/Angie|AS Construcciones|angiesantos/);
  const emailLinks = page.locator('a[href="mailto:marielysc20@gmail.com"]');
  await expect(emailLinks).toHaveCount(2);
  await expect(emailLinks.first()).toHaveText("marielysc20@gmail.com");
  await page.setViewportSize({ width: 320, height: 900 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
