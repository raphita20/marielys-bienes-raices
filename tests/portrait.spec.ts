import { expect, test } from "@playwright/test";

test("shows the supplied portrait without overflow on mobile and desktop", async ({
  page,
}, testInfo) => {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const section = page.locator("#nosotros");
    const portrait = section.getByRole("img", {
      name: "Marielys Carvajal, agente inmobiliaria",
      exact: true,
    });
    await portrait.scrollIntoViewIfNeeded();
    await expect(portrait).toBeVisible();
    await expect
      .poll(() =>
        portrait.evaluate(
          (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
        ),
      )
      .toBe(true);
    const layout = await portrait.evaluate((image) => {
      const frame = image.parentElement!;
      const rect = frame.getBoundingClientRect();
      return {
        square: Math.abs(rect.width - rect.height) < 1,
        radius: getComputedStyle(frame).borderRadius,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    expect(layout).toEqual({ square: true, radius: "50%", overflow: false });
    await expect(section.locator(".art-monogram")).toHaveCount(0);
    await expect(section.getByRole("heading", { level: 2 })).toContainText(
      "confianza",
    );
    await expect(section.locator("figcaption")).toContainText(
      "Tu tranquilidad, siempre primero.",
    );
    if (width === 390 || width === 1280)
      await section.screenshot({
        path: testInfo.outputPath(`portrait-${width}.png`),
        animations: "disabled",
      });
  }
});
