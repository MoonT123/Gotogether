import fs from "node:fs";
import path from "node:path";
import config from "./config/env.js";
import { openDatabase } from "./config/db.js";
import { migrate } from "./db/schema.js";
import { seedIfEmpty, ensureAdmin } from "./db/seed.js";
import { seedDemoReviewsIfMissing } from "./db/demoReviews.js";
import { loadCatalogueIfEmpty } from "./db/loadCatalogue.js";
import { createApp } from "./app.js";
import { logger } from "./utils/logger.js";

const db = openDatabase(config.databasePath);
migrate(db);

const processedDir = path.resolve(import.meta.dirname, "../../ml/data/processed");
const cataloguePath = fs.existsSync(processedDir)
  ? fs.readdirSync(processedDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(processedDir, entry.name, "catalogue.csv"))
      .filter((file) => fs.existsSync(file))
      .sort()
      .at(-1)
  : null;

// Seed trước: import cần các danh mục có sẵn, nếu không server sẽ dừng khi database còn trống.
if (seedIfEmpty(db)) logger.info("[db] Inserted sample categories, places and date ideas.");

if (cataloguePath) {
  const loaded = loadCatalogueIfEmpty(db, cataloguePath);
  logger.info(loaded
    ? `[db] Catalogue imported from ${cataloguePath}: ${loaded.inserted} new, ${loaded.skipped} skipped.`
    : "[db] Catalogue already loaded, keeping the admin's changes. Update it with: npm run import:catalogue -- <catalogue.csv>");
} else {
  logger.info("[db] No processed catalogue found.");
}

const demoReviewsInserted = seedDemoReviewsIfMissing(db);
if (demoReviewsInserted) logger.info(`[db] Inserted ${demoReviewsInserted} clearly labelled demo reviews for prototype places.`);

if (await ensureAdmin(db, { email: config.adminEmail, password: config.adminPassword })) {
  logger.info(`[db] Created admin account ${config.adminEmail}.`);
}

const app = createApp({ db, clientDist: config.clientDist });
const server = app.listen(config.port, () => logger.info(`GoTogether API running at http://localhost:${config.port}`));

let shuttingDown = false;
function shutdown(reason, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${reason} received, shutting down...`);
  server.close(() => {
    db.close();
    process.exit(exitCode);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  logger.error("[fatal] Unhandled promise rejection:", reason);
  shutdown("unhandledRejection", 1);
});
process.on("uncaughtException", (error) => {
  logger.error("[fatal] Uncaught exception:", error);
  shutdown("uncaughtException", 1);
});
