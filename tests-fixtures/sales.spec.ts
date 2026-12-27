import { expect, test } from "@playwright/test";

test("sale cards, details, SEO and sharing images use total sale prices", async ({
  page,
  request,
}, testInfo) => {
  await page.goto("/ventas");
  const cards = page.locator(".property-card");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Terreno en venta");
  await expect(cards.first()).not.toContainText("/ mes");
  await cards.first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Terreno en venta en Sector de prueba",
  );
  await expect(page.locator(".rental-summary")).toContainText(
    "PRECIO DE VENTA",
  );
  await expect(page.locator(".rental-summary")).not.toContainText("/ mes");
  await expect(page.locator('meta[name="description"]')).toHaveCount(1);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /en venta/,
  );
  const structured = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ??
      "{}",
  );
  expect(structured.offers.price).toBe(45000);
  expect(structured.offers.businessFunction).toContain("#Sell");
  expect(structured.offers.priceSpecification.unitText).toBeUndefined();
  const image = await request.get(
    "/inmuebles/00000000-0000-4000-8000-000000000001/opengraph-image",
  );
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toContain("image/png");
  await image.body().then(async (bytes) => {
    const { writeFile } = await import("node:fs/promises");
    await writeFile(testInfo.outputPath("sale-share.png"), bytes);
  });
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.goto("/alquileres");
  await expect(page.locator(".property-card")).toHaveCount(1);
  await expect(page.locator(".property-card")).toContainText("Casa de prueba");
  await expect(page.locator(".property-card")).toContainText("/ mes");
  const privateImage = await request.get(
    "/inmuebles/00000000-0000-4000-8000-000000000003/opengraph-image",
  );
  expect(privateImage.status()).toBe(404);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain(
    "00000000-0000-4000-8000-000000000003",
  );
});
