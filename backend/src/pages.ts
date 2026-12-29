/**
 * Serves the built site. Each page gets its own title and description, and the
 * site content is embedded so the first paint already shows the current text.
 */
import fs from "fs";
import path from "path";
import express, { Router } from "express";
import { NOT_FOUND_PAGE, PAGES } from "../../shared/pages";
import type { SiteBundle } from "../../shared/types";
import { env } from "./config/env";
import { route } from "./middleware";
import { getPublicBundle } from "./services/siteService";

const PUBLIC_PATHS = Object.keys(PAGES).filter((p) => PAGES[p].description);

const attr = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export function renderPage(template: string, pathname: string, bundle: SiteBundle) {
  const page = PAGES[pathname];
  const meta = page ?? NOT_FOUND_PAGE;
  const title = attr(meta.title.ar);
  const description = attr(meta.description ?? "");
  const url = env.APP_URL + (pathname === "/" ? "/" : pathname);
  const image = new URL(bundle.siteConfig.hero.heroImageUrl, env.APP_URL).href;
  const head = [
    `<title>${title}</title>`,
    ...(!meta.description
      ? [`<meta name="robots" content="noindex" />`]
      : [
          `<meta name="description" content="${description}" />`,
          `<link rel="canonical" href="${attr(url)}" />`,
          `<meta property="og:type" content="website" />`,
          `<meta property="og:site_name" content="EL Masry Calisthenics" />`,
          `<meta property="og:locale" content="ar_EG" />`,
          `<meta property="og:title" content="${title}" />`,
          `<meta property="og:description" content="${description}" />`,
          `<meta property="og:url" content="${attr(url)}" />`,
          `<meta property="og:image" content="${attr(image)}" />`,
          `<meta name="twitter:card" content="summary_large_image" />`,
        ]),
  ].join("\n    ");
  // "<" is escaped so that no text in the content can close the script element.
  const data = JSON.stringify(bundle).replace(/</g, "\\u003c");

  const html = template
    .replace(/<!--head-->[\s\S]*<!--\/head-->/, () => head)
    .replace("<!--data-->", () => `<script type="application/json" id="site-data">${data}</script>`);
  return { status: page ? 200 : 404, html };
}

export function createPagesRouter(): Router {
  const router = Router();
  const indexFile = path.join(env.frontendDist, "index.html");

  router.get("/robots.txt", (_req, res) => {
    const blocked = ["/api/", "/admin", "/client", "/login", "/forgot-password", "/reset-password"];
    res
      .type("text/plain")
      .send(
        ["User-agent: *", ...blocked.map((p) => `Disallow: ${p}`), "", `Sitemap: ${env.APP_URL}/sitemap.xml`, ""].join("\n")
      );
  });
  router.get("/sitemap.xml", (_req, res) => {
    const urls = PUBLIC_PATHS.map((p) => `  <url><loc>${attr(env.APP_URL + p)}</loc></url>`).join("\n");
    res
      .type("application/xml")
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
      );
  });

  if (!fs.existsSync(indexFile)) return router;
  const template = fs.readFileSync(indexFile, "utf-8");

  // Built files carry a hash in their name, so they never change.
  router.use(
    "/assets",
    express.static(path.join(env.frontendDist, "assets"), { immutable: true, maxAge: "1y", fallthrough: false })
  );
  router.use(express.static(env.frontendDist, { index: false, maxAge: "7d", redirect: false }));

  router.get(
    "*",
    route(async (req, res) => {
      const pathname = req.path.length > 1 ? req.path.replace(/\/+$/, "") || "/" : req.path;
      // A missing image or video is an error, not a page.
      if (/\.[a-z0-9]{2,5}$/i.test(pathname)) return res.status(404).type("text/plain").send("Not found");
      const { status, html } = renderPage(template, pathname, await getPublicBundle());
      res.status(status).setHeader("Cache-Control", "no-cache");
      res.type("html").send(html);
    })
  );
  return router;
}
