import fs from "node:fs";
import path from "node:path";
import config from "../config/env.js";
import { openDatabase } from "../config/db.js";
import { migrate } from "./schema.js";
import { seedIfEmpty, ensureAdmin } from "./seed.js";

const command = process.argv[2];
if (!["seed", "reset"].includes(command)) {
  console.error("Usage: node src/db/cli.js <seed|reset>");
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
if (await ensureAdmin(db, { email: config.adminEmail, password: config.adminPassword })) {
  console.log(`Admin account created for ${config.adminEmail}.`);
}
db.close();
