/** Empties the test database, then runs the production build against it. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ADMIN_EMAIL, BASE_URL, DATABASE_URL, PORT, TEMPORARY_PASSWORD } from "./settings";

if (!new URL(DATABASE_URL).pathname.includes("test")) {
  throw new Error("E2E_DATABASE_URL must point to a database with 'test' in its name");
}

const root = path.join(__dirname, "..");
Object.assign(process.env, {
  NODE_ENV: "production",
  DATABASE_URL,
  JWT_SECRET: "browser-tests-signing-key-".repeat(3),
  APP_URL: BASE_URL,
  HOST: "127.0.0.1",
  PORT: String(PORT),
  // Each test then has its own address for the rate limits.
  TRUST_PROXY: "1",
  UPLOAD_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "elmasry-e2e-")),
  ADMIN_EMAIL,
  ADMIN_PASSWORD: TEMPORARY_PASSWORD,
  SMTP_HOST: "",
  SMTP_USER: "",
  SMTP_PASS: "",
  SEED_DEMO_DATA: "false",
});

execFileSync(process.execPath, [path.join(root, "backend/prisma/cli.cjs"), "migrate", "reset", "--force", "--skip-seed", "--skip-generate"], {
  stdio: "inherit",
});
require(path.join(root, "backend/dist/server.js"));
