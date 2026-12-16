import fs from "node:fs";
import path from "node:path";
import config from "../config/env.js";
import { openDatabase } from "../config/db.js";
import { migrate } from "./schema.js";
import { seedIfEmpty, ensureAdmin } from "./seed.js";
import { seedDemoReviewsIfMissing } from "./demoReviews.js";
import { importCatalogue } from "./importCatalogue.js";

const command = process.argv[2];
if (!["seed", "reset", "import-catalogue"].includes(command)) {
  console.error("Usage: node src/db/cli.js <seed|reset|import-catalogue <catalogue.csv>>");
  process.exit(1);
}

if (command === "reset" && config.databasePath !== ":memory:") {
  const base = path.resolve(import.meta.dirname, "../..", config.databasePath);
  for (const suffix of ["", "-wal", "-shm"]) fs.rmSync(base + suffix, { force: true });
  console.log("Database deleted.");
}

const db = openDatabase(config.databasePath);
migrate(db);
console.log(seedIfEmpty(db) ? "Sample data inserted." : "Sample data already present.");
const demoReviewsInserted = seedDemoReviewsIfMissing(db);
console.log(demoReviewsInserted
  ? `${demoReviewsInserted} clearly labelled demo reviews inserted.`
  : "Demo reviews already seeded, or no matching prototype places found.");
if (command === "import-catalogue") {
  const file = process.argv[3];
  if (!file || !fs.existsSync(file)) {
    console.error("Usage: node src/db/cli.js import-catalogue <path/to/catalogue.csv>");
    process.exit(1);
  }
  const { inserted, updated, skipped } = importCatalogue(db, path.resolve(file));
  console.log(`Catalogue imported: ${inserted} new, ${updated} updated, ${skipped} skipped.`);
}
if (await ensureAdmin(db, { email: config.adminEmail, password: config.adminPassword })) {
  console.log(`Admin account created for ${config.adminEmail}.`);
}
db.close();
