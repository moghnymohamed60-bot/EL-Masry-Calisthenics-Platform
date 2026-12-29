import { randomBytes } from "crypto";
import { env } from "../src/config/env";
import { ensureAdmin, seedContent, seedDemoClients } from "../src/seed";
import { prisma } from "../src/storage/prisma";

async function main() {
  console.log((await seedContent()) ? "Site content created." : "Site content already exists, left as it is.");

  const admin = await ensureAdmin();
  if (admin === "created") console.log(`Admin created: ${env.ADMIN_EMAIL} (password change required at first login).`);
  if (admin === "exists") console.log("An admin already exists, left as it is.");
  if (admin === "missing-settings") {
    console.warn("No admin exists. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env, then run this again.");
  }

  if (env.SEED_DEMO_DATA) {
    const password = randomBytes(9).toString("base64url");
    const emails = await seedDemoClients(password);
    console.log(`Demo clients: ${emails.join(", ")}. Password for newly created ones: ${password}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
