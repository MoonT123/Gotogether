import config from "./config/env.js";
import { openDatabase } from "./config/db.js";
import { migrate } from "./db/schema.js";
import { seedIfEmpty, ensureAdmin } from "./db/seed.js";
import { createApp } from "./app.js";
import { logger } from "./utils/logger.js";

const db = openDatabase(config.databasePath);
migrate(db);
if (seedIfEmpty(db)) logger.info("[db] Inserted sample categories, places and date ideas.");
if (await ensureAdmin(db, { email: config.adminEmail, password: config.adminPassword })) {
  logger.info(`[db] Created admin account ${config.adminEmail}.`);
}

const app = createApp({ db });
const server = app.listen(config.port, () => logger.info(`GoTogether API running at http://localhost:${config.port}`));

function shutdown(signal) {
  logger.info(`${signal} received, shutting down...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
