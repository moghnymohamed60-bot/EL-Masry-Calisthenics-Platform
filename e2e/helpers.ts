import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";
import { BASE_URL } from "./settings";

export type Lang = "ar" | "en";

let visitors = 0;
/** Its own address, so that one test does not use up the rate limit of another. */
export const visitorHeaders = () => ({
  "x-forwarded-for": `10.${process.pid % 250}.${Math.floor(++visitors / 250)}.${(visitors % 250) + 1}`,
});

/** Collects everything the browser complains about on the site's own pages. */
export function watch(page: Page, problems: string[] = []): string[] {
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error" && message.type() !== "warning") return;
    const url = message.location().url;
    // Embedded players are other companies' pages.
    if (url && !url.startsWith(BASE_URL)) return;
    problems.push(`${message.type()}: ${message.text()} (${url})`);
  });
  page.on("response", (response) => {
    if (response.url().startsWith(BASE_URL) && response.status() >= 500) {
      problems.push(`${response.status()} ${response.url()}`);
    }
  });
  return problems;
}

export const test = base.extend<{ problems: string[] }>({
  context: async ({ context }, use) => {
    const headers = visitorHeaders();
    await context.route(`${BASE_URL}/**`, (route) =>
      route.continue({ headers: { ...route.request().headers(), ...headers } })
    );
    // Video players are not part of what is tested here.
    await context.route(/youtube\.com|youtube-nocookie\.com|vimeo\.com/, (route) =>
      route.fulfill({ contentType: "text/html", body: "<title>player</title>" })
    );
    await use(context);
  },
  problems: [
    async ({ page }, use) => {
      const problems = watch(page);
      await use(problems);
      expect(problems, "browser errors").toEqual([]);
    },
    { auto: true },
  ],
});

export async function setLang(page: Page, lang: Lang) {
  await page.addInitScript((value) => localStorage.setItem("elmasry_lang", value), lang);
}

/** Scrolls through the page so that lazy images load, then looks for common faults. */
export async function checkPage(page: Page, name: string) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    scrollTo({ top: 0, behavior: "instant" });
  });
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.images].filter((i) => i.checkVisibility() && !(i.complete && i.naturalWidth > 0)).map((i) => i.src)
        ),
      { message: `${name}: images that did not load` }
    )
    .toEqual([]);

  const wide = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= width) return [];
    return [...document.querySelectorAll("body *")]
      .filter((e) => e.getBoundingClientRect().right > width + 1 || e.getBoundingClientRect().left < -1)
      .slice(0, 5)
      .map((e) => `${e.tagName} ${e.className}`);
  });
  expect(wide, `${name}: wider than the screen`).toEqual([]);

  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("iframe")
    .analyze();
  const summary = violations.flatMap((v) => v.nodes.slice(0, 4).map((n) => `${v.id}: ${n.target.join(" ")} ${n.any[0]?.message ?? ""}`));
  expect.soft(summary, `${name}: accessibility`).toEqual([]);
}
