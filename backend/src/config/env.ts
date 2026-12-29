/**
 * The only place that reads process.env. Production refuses to start with a
 * missing or weak setting instead of falling back to an insecure default.
 */
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

function findProjectRoot(): string {
  for (const start of [__dirname, process.cwd()]) {
    let dir = start;
    while (dir !== path.dirname(dir)) {
      const manifest = path.join(dir, "package.json");
      if (
        fs.existsSync(manifest) &&
        JSON.parse(fs.readFileSync(manifest, "utf-8")).name === "el-masry-calisthenics"
      ) {
        return dir;
      }
      dir = path.dirname(dir);
    }
  }
  return process.cwd();
}

export const PROJECT_ROOT = findProjectRoot();
dotenv.config({ path: path.join(PROJECT_ROOT, ".env"), quiet: true } as dotenv.DotenvConfigOptions);

const flag = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v === "" ? undefined : v === "true" || v === "1"));
const optional = z
  .string()
  .trim()
  .optional()
  .transform((v) => v || undefined);

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().startsWith("mysql://", "must be a mysql:// connection string"),
  JWT_SECRET: z.string().min(32, "must be at least 32 characters (openssl rand -hex 48)"),
  APP_URL: z
    .url("must be the public address of the site, such as https://example.com")
    .default("http://localhost:3000")
    .transform((v) => v.replace(/\/+$/, "")),
  HOST: z.string().default("127.0.0.1"),
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
  UPLOAD_DIR: z.string().default("./uploads"),
  ADMIN_EMAIL: optional,
  ADMIN_PASSWORD: optional,
  ADMIN_NOTIFY_EMAIL: optional,
  SMTP_HOST: optional,
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_SECURE: flag,
  /** Set to false only for a mail catcher on your own machine. */
  SMTP_REQUIRE_TLS: flag,
  SMTP_USER: optional,
  SMTP_PASS: optional,
  MAIL_FROM: optional,
  MAIL_REPLY_TO: optional,
  SEED_DEMO_DATA: flag,
});

function loadEnv() {
  const parsed = EnvSchema.safeParse(process.env);
  const problems = parsed.success
    ? []
    : parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);

  if (parsed.success) {
    const e = parsed.data;
    if (e.NODE_ENV === "production") {
      if (!e.APP_URL.startsWith("https://") && !/^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(e.APP_URL)) {
        problems.push("APP_URL: must start with https:// in production");
      }
      if (/replace|change.?me|secret-jwt-key/i.test(e.JWT_SECRET)) {
        problems.push("JWT_SECRET: is a placeholder, generate a real one (openssl rand -hex 48)");
      }
      if (e.SEED_DEMO_DATA) problems.push("SEED_DEMO_DATA: is not allowed in production");
    }
    if (e.SMTP_HOST && !e.MAIL_FROM) problems.push("MAIL_FROM: is required when SMTP_HOST is set");
    if (Boolean(e.SMTP_USER) !== Boolean(e.SMTP_PASS)) {
      problems.push("SMTP_USER and SMTP_PASS: set both or neither");
    }
  }

  if (problems.length || !parsed.success) {
    console.error("Invalid configuration, see .env.example:\n  - " + problems.join("\n  - "));
    process.exit(1);
  }
  return parsed.data;
}

const raw = loadEnv();

export const env = {
  ...raw,
  isProduction: raw.NODE_ENV === "production",
  isHttps: raw.APP_URL.startsWith("https://"),
  uploadDir: path.resolve(PROJECT_ROOT, raw.UPLOAD_DIR),
  frontendDist: path.join(PROJECT_ROOT, "frontend", "dist"),
  frontendPublic: path.join(PROJECT_ROOT, "frontend", "public"),
  smtpConfigured: Boolean(raw.SMTP_HOST),
};
