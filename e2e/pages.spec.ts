import { expect } from "@playwright/test";
import { checkPage, type Lang, setLang, test } from "./helpers";

const PATHS = ["/", "/pricing", "/exercises", "/client", "/admin", "/forgot-password", "/reset-password", "/no-such-page"];

for (const lang of ["ar", "en"] as Lang[]) {
  for (const path of PATHS) {
    test(`${path} in ${lang}`, async ({ page, problems }) => {
      await setLang(page, lang);
      const response = await page.goto(path);
      const missing = path === "/no-such-page";
      expect(response!.status()).toBe(missing ? 404 : 200);
      await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      await expect(page.locator("h1").first()).toBeVisible();
      await page.waitForLoadState("networkidle");
      await checkPage(page, `${path} ${lang}`);
      // The browser itself logs the 404 of the page asked for.
      if (missing) problems.splice(0, problems.length, ...problems.filter((p) => !p.includes("404")));
    });
  }
}

test("every link on the public pages leads somewhere", async ({ page, request }) => {
  const internal = new Set<string>();
  const external = new Set<string>();
  for (const path of ["/", "/pricing", "/exercises", "/client"]) {
    await page.goto(path);
    await page.locator("h1").first().waitFor();
    for (const link of await page.locator("a[href]").all()) {
      const href = (await link.getAttribute("href"))!;
      (href.startsWith("/") ? internal : external).add(href);
    }
  }
  expect(internal.size).toBeGreaterThan(5);
  for (const href of internal) {
    expect((await request.get(href)).status(), href).toBe(200);
    const hash = href.split("#")[1];
    if (hash) {
      await page.goto(href);
      await expect(page.locator(`[id="${hash}"]`), href).toHaveCount(1);
    }
  }
  for (const href of external) expect(href).toMatch(/^(https:\/\/|mailto:|tel:|#)/);
});

test("the same content is embedded, indexed and protected", async ({ request }) => {
  const home = await request.get("/");
  const html = await home.text();
  expect(html).toContain('rel="canonical"');
  expect(html).toContain('id="site-data"');
  expect(home.headers()["content-security-policy"]).toContain("script-src 'self'");
  expect(home.headers()["x-powered-by"]).toBeUndefined();
  expect(await (await request.get("/client")).text()).toContain("noindex");
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/pricing");
  expect((await request.get("/images/missing.jpeg")).status()).toBe(404);
  expect((await request.get("/api/admin/subscriptions")).status()).toBe(401);
});

test("language, currency and library filters", async ({ page }) => {
  await setLang(page, "en");
  await page.goto("/pricing");
  await page.getByRole("button", { name: /currency|EGP/i }).first().click();
  await page.getByRole("button", { name: /USD/ }).or(page.getByRole("option", { name: /USD/ })).first().click();
  await expect(page.locator("main")).toContainText("$");
  await page.reload();
  await expect(page.locator("main")).toContainText("$");

  await page.goto("/exercises");
  await page.getByPlaceholder("Search exercise or skill...").fill("handstand");
  await expect(page.getByRole("button", { name: /Freestanding Handstand/ }).first()).toBeVisible();
  await expect(page.getByText("Pistol", { exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: /Freestanding Handstand/ }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await checkPage(page, "exercise dialog");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the guided video plays from this site", async ({ page }) => {
  await setLang(page, "en");
  await page.goto("/exercises");
  await page.getByPlaceholder("Search exercise or skill...").fill("muscle");
  await page.getByRole("button", { name: /Muscle-Up/i }).first().click();
  const video = page.getByRole("dialog").locator("video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(0);
  const href = await page.getByRole("dialog").locator("a[download]").first().getAttribute("href");
  expect((await page.request.head(href!)).status()).toBe(200);
});
