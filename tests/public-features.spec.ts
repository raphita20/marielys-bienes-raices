import { expect, test } from "@playwright/test";
import { writeFile } from "node:fs/promises";

test("location search, contacts and privacy work on mobile", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Marielys Carvajal | Bienes & Raíces");
  await expect(
    page.locator('link[rel="icon"][type="image/svg+xml"]'),
  ).toHaveAttribute("href", /\/icon\.svg/);
  const search = page.getByLabel("Buscar por ciudad o sector");
  const results = page.locator("#busqueda-resultados a[href^='/inmuebles/']");
  let count = 0;
  for (const query of [
    "PORTOVIEJO",
    "Portoviejo",
    "portoviejo",
    "portovijeo",
  ]) {
    await search.fill(query);
    if (!count) count = await results.count();
    expect(await results.count()).toBe(count);
  }
  expect(count).toBeGreaterThan(0);
  await expect(
    page.locator('a[href^="https://wa.me/593986902559"]').first(),
  ).toHaveAttribute("target", "_blank");
  await expect(
    page.locator('a[href="https://www.tiktok.com/@bienesraicesmarielys"]'),
  ).toBeVisible();
  await page.getByRole("link", { name: "Aviso de privacidad" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Política de privacidad y tratamiento de datos personales",
  );
  await page.setViewportSize({ width: 320, height: 850 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
});

test("published listing metadata, share images and indexing routes", async ({
  page,
  request,
}, testInfo) => {
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain("Disallow: /admin");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  expect(xml).toContain("/privacidad");
  expect(xml).not.toContain("/admin");
  const url = xml.match(/<loc>([^<]+\/inmuebles\/[^<]+)<\/loc>/)?.[1];
  expect(url).toBeTruthy();
  const path = new URL(url!).pathname;
  await page.goto(path);
  await expect(
    page.getByRole("button", { name: "Compartir inmueble" }),
  ).toBeVisible();
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /\/opengraph-image/,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    url!,
  );
  const image = await request.get(`${path}/opengraph-image`);
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toContain("image/png");
  expect((await image.body()).byteLength).toBeGreaterThan(10000);
  await writeFile(
    testInfo.outputPath("property-share.png"),
    await image.body(),
  );
  await page.setViewportSize({ width: 320, height: 850 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  for (const icon of [
    "/favicon.ico",
    "/icon.svg",
    "/apple-icon.png",
    "/images/og-marielys.png",
  ])
    expect((await request.get(icon)).ok()).toBe(true);
  expect(
    (
      await request.get(
        "/inmuebles/00000000-0000-0000-0000-000000000000/opengraph-image",
      )
    ).status(),
  ).toBe(404);
});
