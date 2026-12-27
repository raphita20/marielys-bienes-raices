import { expect, test } from "@playwright/test";

const types = ["Departamento", "Casa", "Local", "Oficina", "Terreno"];

test("public filters show the five requested categories", async ({ page }) => {
  await page.goto("/");
  const select = page.getByRole("combobox", {
    name: "Tipo de inmueble",
    exact: true,
  });
  await expect(select.locator("option")).toHaveText([
    "Todos los tipos",
    ...types,
  ]);
  for (const type of types) {
    await expect(
      page.getByRole("button", { name: type, exact: true }),
    ).toBeVisible();
    await select.selectOption(type);
    await expect(select).toHaveValue(type);
  }
  await select.selectOption("Departamento");
  expect(
    await page.locator("#busqueda-resultados a[href^='/inmuebles/']").count(),
  ).toBeGreaterThan(0);
});

test("owner can select land, save it and reopen the draft in isolated demo", async ({
  page,
}) => {
  await page.goto("/admin/vista-previa");
  await page
    .getByRole("button", { name: "Agregar inmueble", exact: true })
    .click();
  const select = page.getByRole("combobox", {
    name: "Tipo de inmueble",
    exact: true,
  });
  await expect(select).toHaveValue("Departamento");
  await expect(select.locator("option")).toHaveText(types);
  await select.selectOption("Terreno");
  await page.getByLabel("Título del anuncio").fill("Terreno de prueba");
  await page
    .getByLabel("Descripción y condiciones")
    .fill("Terreno de demostración. Consultar condiciones del alquiler.");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByLabel("Ciudad", { exact: true }).fill("Portoviejo");
  await page.getByLabel("Precio mensual").fill("200");
  await page.getByLabel("Superficie en m²").fill("500");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page
    .getByRole("button", { name: "Guardar borrador y salir", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Mis inmuebles" }),
  ).toBeVisible();
  const card = page.locator(".owner-property-card").filter({
    has: page.getByRole("heading", {
      name: "Terreno de prueba",
      exact: true,
    }),
  });
  await card.getByRole("button", { name: /Editar/ }).click();
  await expect(
    page.getByRole("combobox", { name: "Tipo de inmueble", exact: true }),
  ).toHaveValue("Terreno");
});
