/** Runs the Prisma CLI with the settings from the project's .env file, on any system. */
const path = require("path");
const { spawnSync } = require("child_process");

require("dotenv").config({ path: path.join(__dirname, "../../.env"), quiet: true });
const { status } = spawnSync(
  process.execPath,
  [require.resolve("prisma/build/index.js"), ...process.argv.slice(2)],
  { stdio: "inherit", cwd: path.join(__dirname, "..") }
);
process.exit(status ?? 1);
