import { expect, test, type Page } from "@playwright/test";

async function palette(page: Page) {
  return page.evaluate(() => {
    const get = (selector: string) => {
      const el = document.querySelector(selector);
      if (!el) throw new Error(`Missing theme test element: ${selector}`);
      const style = getComputedStyle(el);
      return {
        background: style.backgroundColor,
        color: style.color,
        scheme: style.colorScheme,
      };
    };
    return {
      canvas: get("html"),
      body: get("body"),
      header: get(".header"),
      text: get(".hero-copy > p"),
      search: get(".search-panel"),
      button: get(".hero-copy .button"),
      contact: get(".contact-section"),
      select: get(".search-panel select"),
      input: get(".search-panel input"),
    };
  });
}

test("keeps brand colors when dark mode is enabled and changed live", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const light = await palette(page);
  expect(light.body.background).toBe("rgb(250, 247, 244)");
  expect(light.body.color).toBe("rgb(36, 33, 34)");
  expect(light.text.color).toBe("rgb(73, 65, 68)");
  expect(light.button.background).toBe("rgb(126, 53, 71)");
  expect(light.button.color).toBe("rgb(255, 255, 255)");
  expect(light.contact.background).toBe("rgb(242, 223, 220)");
  await page.emulateMedia({ colorScheme: "dark" });
  expect(
    await page.evaluate(
      () => matchMedia("(prefers-color-scheme: dark)").matches,
    ),
  ).toBe(true);
  expect(await palette(page)).toEqual(light);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("dark-preference.png"),
    fullPage: true,
    scale: "css",
  });
});

test("announces light-only rendering in the initial HTML without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    colorScheme: "dark",
  });
  const page = await context.newPage();
  try {
    await page.goto(baseURL!);
    await expect(
      page.locator('head meta[name="color-scheme"]'),
    ).toHaveAttribute("content", "only light");
    await expect(
      page.locator('head meta[name="supported-color-schemes"]'),
    ).toHaveAttribute("content", "light");
    await expect(page.locator('head meta[name="theme-color"]')).toHaveAttribute(
      "content",
      "#faf7f4",
    );
    await expect(page.locator("html")).toHaveCSS(
      "background-color",
      "rgb(250, 247, 244)",
    );
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(250, 247, 244)",
    );
    expect(
      await page.locator("html").evaluate((el) => el.style.colorScheme),
    ).toContain("only");
  } finally {
    await context.close();
  }
});

test("keeps the private panel light under a dark system preference", async ({
  page,
}) => {
  await page.goto("/admin");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(250, 247, 244)",
  );
  await expect(page.locator("body")).toHaveCSS("color", "rgb(36, 33, 34)");
  expect(
    await page
      .locator("html")
      .evaluate((el) => getComputedStyle(el).colorScheme),
  ).toContain("light");
});

test("opts out of Chromium automatic darkening", async ({
  page,
  browserName,
}, testInfo) => {
  test.skip(
    browserName !== "chromium",
    "Chromium-specific auto darkening; WebKit is covered by the dark-preference tests.",
  );
  const cdp = await page.context().newCDPSession(page);
  await page.goto("/");
  const lightPixels = await page.screenshot({
    clip: { x: 0, y: 0, width: 10, height: 10 },
  });
  await cdp.send("Emulation.setAutoDarkModeOverride", { enabled: true });
  await page.reload();
  await expect(page.locator('head meta[name="color-scheme"]')).toHaveAttribute(
    "content",
    "only light",
  );
  const canvas = await page.evaluate(() => {
    const probe = document.createElement("div");
    // Inherit the document's ONLY light scheme, as the real controls do.
    // Setting plain `light` here would opt this probe back into auto-darkening.
    probe.style.cssText = "background-color: Canvas; display: none";
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  expect(canvas).toBe("rgb(255, 255, 255)");
  expect((await palette(page)).body.background).toBe("rgb(250, 247, 244)");
  const autoDarkPixels = await page.screenshot({
    clip: { x: 0, y: 0, width: 10, height: 10 },
  });
  expect(autoDarkPixels.equals(lightPixels)).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("chrome-auto-dark.png"),
    fullPage: true,
  });
  await cdp.detach();
});
