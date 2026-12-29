import compression from "compression";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler } from "./middleware";
import { createPagesRouter } from "./pages";
import { apiRouter } from "./routes";

export function createApp() {
  const app = express();
  app.set("trust proxy", env.TRUST_PROXY);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "default-src": ["'self'"],
          "script-src": ["'self'"],
          "style-src": ["'self'"],
          "font-src": ["'self'"],
          "connect-src": ["'self'"],
          "img-src": ["'self'", "data:", "blob:", "https:"],
          "media-src": ["'self'", "blob:", "https:"],
          "frame-src": [
            "https://www.youtube.com",
            "https://www.youtube-nocookie.com",
            "https://player.vimeo.com",
          ],
          "frame-ancestors": ["'none'"],
          "upgrade-insecure-requests": env.isHttps ? [] : null,
        },
      },
      strictTransportSecurity: env.isHttps ? { maxAge: 31_536_000 } : false,
      xFrameOptions: { action: "deny" },
      // The YouTube player refuses to play (error 153) when the referrer is hidden from it.
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    })
  );
  app.use(compression());

  app.use("/api", apiRouter);
  app.use(
    "/uploads",
    express.static(env.uploadDir, { immutable: true, maxAge: "1y", index: false, dotfiles: "ignore" }),
    (_req, res) => {
      res.status(404).type("text/plain").send("Not found");
    }
  );
  app.use(createPagesRouter());
  app.use(errorHandler);
  return app;
}
