import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8, zipSync, strToU8 } from "fflate";

test("manual ZIP backup, 15-day reminder and confirmed recovery work in isolated demo", async ({
  page,
  context,
}, testInfo) => {
  const photo = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN1cAAAAASUVORK5CYII=",
    "base64",
  );
  await context.route("https://images.unsplash.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: photo }),
  );
  const writes: string[] = [];
  await context.route(
    "https://alvjeyewgvsvjciypvdq.supabase.co/**",
    (route) => {
      writes.push(route.request().url());
      return route.abort();
    },
  );
  await page.clock.install();
  let downloads = 0;
  page.on("download", () => downloads++);
  await page.goto("/admin/vista-previa");
  const panel = page.getByRole("region", { name: "Copias de seguridad" });
  await expect(panel).toContainText(
    "Recordatorio: guarda una copia cada 15 días",
  );
  expect(downloads).toBe(0);
  await panel.getByRole("button", { name: "Ver opciones" }).click();
  const promise = page.waitForEvent("download");
  await panel
    .getByRole("button", { name: "Descargar copia de seguridad" })
    .click();
  const download = await promise;
  const path = testInfo.outputPath("demo-backup.zip");
  await download.saveAs(path);
  const entries = unzipSync(new Uint8Array(await readFile(path)));
  const manifest = JSON.parse(strFromU8(entries["manifest.json"]));
  expect(manifest.properties).toHaveLength(2);
  expect(manifest.photos).toHaveLength(1);
  expect(manifest.preview).toBe(true);
  expect(Buffer.from(entries["photos/example-cover"])).toEqual(photo);
  await expect(panel).toContainText(
    "Recordatorio: guarda una copia cada 15 días",
  );
  await panel.getByRole("button", { name: "Ya guardé mi copia" }).click();
  await expect(panel).not.toContainText(
    "Recordatorio: guarda una copia cada 15 días",
  );
  await page.clock.fastForward(14 * 24 * 60 * 60 * 1000);
  await expect(panel).not.toContainText(
    "Recordatorio: guarda una copia cada 15 días",
  );
  await page.clock.fastForward(24 * 60 * 60 * 1000 + 60001);
  await expect(panel).toContainText(
    "Recordatorio: guarda una copia cada 15 días",
  );
  expect(downloads).toBe(1);
  const card = page
    .locator(".owner-property-card")
    .filter({ hasText: "Apartamento luminoso · Ejemplo" });
  await card.getByRole("button", { name: "Editar inmueble" }).click();
  await page
    .getByLabel("Título del anuncio")
    .fill("Cambiado después de la copia");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByLabel("Precio mensual", { exact: true }).fill("990");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Revisar publicación" }).click();
  await page
    .getByRole("button", { name: "Guardar cambios", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Cambiado después de la copia" }),
  ).toBeVisible();
  await panel.getByRole("button", { name: "Ver opciones" }).click();
  await panel
    .getByLabel("Seleccionar copia de seguridad ZIP")
    .setInputFiles(path);
  await expect(
    panel.getByRole("heading", { name: "Revisar recuperación" }),
  ).toBeVisible();
  const restore = panel.getByRole("button", { name: "Confirmar recuperación" });
  await expect(restore).toBeDisabled();
  await panel
    .getByRole("checkbox", { name: /Entiendo que los inmuebles/ })
    .check();
  await panel
    .getByLabel("Confirmar recuperación", { exact: true })
    .fill("RESTAURAR");
  await restore.click();
  await expect(panel).toContainText("Recuperación completada");
  const original = page
    .locator(".owner-property-card")
    .filter({ hasText: "Apartamento luminoso · Ejemplo" });
  await expect(original).toBeVisible();
  await expect(original.locator(".owner-card-price")).toContainText("850");
  await expect(
    page.getByRole("heading", { name: "Cambiado después de la copia" }),
  ).toHaveCount(0);
  await panel.getByLabel("Seleccionar copia de seguridad ZIP").setInputFiles({
    name: "invalid.zip",
    mimeType: "application/zip",
    buffer: Buffer.from(zipSync({ "wrong.json": strToU8("{}") }, { level: 0 })),
  });
  await expect(panel.getByRole("alert")).toContainText(
    "copia original descargada",
  );
  await page.setViewportSize({ width: 320, height: 900 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await panel.screenshot({ path: testInfo.outputPath("backup-panel.png") });
  expect(writes).toEqual([]);
});
