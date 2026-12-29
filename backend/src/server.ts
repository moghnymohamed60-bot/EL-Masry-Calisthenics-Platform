import { createApp } from "./app";
import { env } from "./config/env";
import { closeTransport, verifySmtp } from "./email/outbox";
import { startScheduler } from "./jobs/scheduler";
import { ensureAdmin, seedContent } from "./seed";
import { prisma } from "./storage/prisma";
import { isUploadDirWritable } from "./storage/uploads";

const SHUTDOWN_LIMIT_MS = 15_000;

async function start() {
  await prisma.$connect();
  if (await seedContent()) console.log("Site content created.");
  if ((await ensureAdmin()) === "missing-settings") {
    console.warn("No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD, then restart.");
  }
  if (!isUploadDirWritable()) console.error(`UPLOAD_DIR is not writable, uploads will fail: ${env.uploadDir}`);

  const server = createApp().listen(env.PORT, env.HOST, () => {
    console.log(`EL Masry Calisthenics is running on http://${env.HOST}:${env.PORT}`);
  });
  // Large videos on a slow connection take longer than Node's default of five minutes.
  server.requestTimeout = 30 * 60_000;
  server.on("error", (error) => {
    console.error("The server could not start:", error.message);
    process.exit(1);
  });

  const stopScheduler = startScheduler();
  void verifySmtp().then((problem) => {
    if (problem) console.warn(`Email is not working: ${problem}. Messages wait in the outbox.`);
    else console.log("Email server connection verified.");
  });

  let stopping = false;
  const stop = async (signal: string) => {
    if (stopping) return;
    stopping = true;
    console.log(`${signal} received, shutting down.`);
    setTimeout(() => process.exit(1), SHUTDOWN_LIMIT_MS).unref();
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeIdleConnections();
    });
    await stopScheduler();
    closeTransport();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on("SIGTERM", () => void stop("SIGTERM"));
  process.on("SIGINT", () => void stop("SIGINT"));
}

start().catch((error) => {
  console.error("Start-up failed:", error);
  process.exit(1);
});
