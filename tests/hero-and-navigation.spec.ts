import { expect, test } from "@playwright/test";

test("hero uses the supplied full photo and keeps its message outside the image", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  const hero = page.locator(".hero");
  const photo = hero.getByRole("img", {
    name: "Marielys Carvajal presentando una propiedad",
    exact: true,
  });
  const caption = hero.locator(".hero-label");
  await expect(photo).toHaveAttribute(
    "src",
    /marielys-mostrando-propiedad\.webp/,
  );
  await expect(caption).toContainText("Un lugar para ti.");
  await expect(caption).toContainText("El comienzo de algo bonito.");
  await expect(
    page.getByText("Imagen de inspiración · no corresponde a un anuncio", {
      exact: true,
    }),
  ).toHaveCount(0);
  for (const width of [320, 390, 768, 1280, 1600, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect
      .poll(() =>
        photo.evaluate(
          (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
        ),
      )
      .toBe(true);
    const imageBounds = await photo.boundingBox();
    const captionBounds = await caption.boundingBox();
    expect(imageBounds).not.toBeNull();
    expect(captionBounds!.y).toBeGreaterThanOrEqual(
      imageBounds!.y + imageBounds!.height + 8,
    );
    expect(
      Math.abs(imageBounds!.width / imageBounds!.height - 1086 / 1448),
    ).toBeLessThan(0.005);
    await expect(photo).toHaveCSS("object-fit", "contain");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if ([390, 1280].includes(width))
      await hero.screenshot({
        path: testInfo.outputPath(`hero-${width}.png`),
        animations: "disabled",
        scale: "css",
      });
  }
});

test("public pages do not advertise the admin while direct private access still works", async ({
  page,
}) => {
  await page.goto("/");
  const propertyPath = await page
    .locator(".property-card")
    .first()
    .locator(".property-body")
    .getAttribute("href");
  expect(propertyPath).toBeTruthy();
  for (const path of [
    "/",
    "/ventas",
    "/alquileres",
    "/privacidad",
    propertyPath!,
  ]) {
    await page.goto(path);
    await expect(
      page.locator('a[href*="/admin"], a[href*="marielys-administracion"]'),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Acceso privado", exact: true }),
    ).toHaveCount(0);
  }
  await page.goto("/admin");
  await expect(
    page.getByRole("button", { name: "Entrar a mis inmuebles" }),
  ).toBeVisible();
});
