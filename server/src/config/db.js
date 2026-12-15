import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Opens (and creates, if needed) the SQLite database. Use ":memory:" for tests. */
export function openDatabase(file) {
  let target = file;
  if (file !== ":memory:") {
    target = path.isAbsolute(file) ? file : path.resolve(serverRoot, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
  }
  const db = new DatabaseSync(target);
  db.exec("PRAGMA foreign_keys = ON;");
  if (file !== ":memory:") db.exec("PRAGMA journal_mode = WAL;");
  return db;
}

/** Runs fn inside a transaction. fn must be synchronous. */
export function withTransaction(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export const isUniqueViolation = (error) =>
  typeof error?.message === "string" && error.message.includes("UNIQUE constraint failed");
