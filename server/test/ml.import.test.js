// Acceptance test for spec 004: AC-18 (import of the exported places, upsert by place_key; FR-12, FR-13, C13).
// LOCKED after QA approval (step 7). Do not edit to make code pass.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDatabase, migrate, seedIfEmpty, importPlaces, exportRecord } from "./support/mlApp.js";

const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const RECORDS = [
  exportRecord("ChIJ-test-unrated", { rating: null }),
  exportRecord("ChIJ-test-cafe", { venue: "café", rating: 4.8, reviewCount: 20, km: 1, city: "Đồng Nai" }),
  exportRecord("ChIJ-test-restaurant", { rating: 4.5, reviewCount: 100, km: 2 }),
];

function seededDb() {
  const db = openDatabase(":memory:");
  migrate(db);
  seedIfEmpty(db);
  return db;
}

const catalogue = (db) =>
  db.prepare(
    `SELECT p.*, c.name AS category FROM places p JOIN categories c ON c.id = p.category_id
     WHERE p.place_key IS NOT NULL ORDER BY p.place_key`
  ).all();

test("AC-18: importing twice stores each place once, maps categories and keeps unknown values NULL", () => {
  const db = seededDb();
  const samples = db.prepare("SELECT COUNT(*) AS n FROM places").get().n;

  assert.deepEqual(importPlaces(db, RECORDS), { inserted: 3, updated: 0, unchanged: 0 });
  assert.deepEqual(importPlaces(db, RECORDS), { inserted: 0, updated: 0, unchanged: 3 });

  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM places").get().n, samples + 3);
  const rows = Object.fromEntries(catalogue(db).map((r) => [r.place_key, r]));
  assert.equal(rows["ChIJ-test-cafe"].category, "Coffee Shops");
  assert.equal(rows["ChIJ-test-restaurant"].category, "Restaurants");

  const unrated = rows["ChIJ-test-unrated"];
  assert.equal(unrated.price_min, null);
  assert.equal(unrated.price_max, null);
  assert.equal(unrated.description, null);
  assert.equal(unrated.opening_hours, null);
  assert.equal(unrated.seed_rating, 0);
  assert.equal(unrated.seed_reviews, 0);

  const cafe = rows["ChIJ-test-cafe"];
  assert.equal(cafe.name, RECORDS[1].name);
  assert.equal(cafe.city, "Đồng Nai"); // C24: the city comes from the file
  assert.equal(rows["ChIJ-test-restaurant"].city, "Ho Chi Minh City");
  assert.equal(cafe.area, "Hạnh Thông");
  assert.equal(cafe.address, RECORDS[1].address);
  assert.equal(cafe.opening_hours, "Hằng ngày 07:00–22:00");
  assert.equal(cafe.seed_rating, 4.8);
  assert.equal(cafe.seed_reviews, 20);
  assert.equal(cafe.lat, RECORDS[1].lat);
  assert.equal(cafe.lng, RECORDS[1].lng);
  db.close();
});

test("AC-18: a changed field is updated, not inserted again (C13)", () => {
  const db = seededDb();
  importPlaces(db, RECORDS);
  const idBefore = db.prepare("SELECT id FROM places WHERE place_key = 'ChIJ-test-cafe'").get().id;
  const changed = RECORDS.map((r) => (r.place_key === "ChIJ-test-cafe" ? { ...r, name: "Tên Mới Giả" } : r));

  assert.deepEqual(importPlaces(db, changed), { inserted: 0, updated: 1, unchanged: 2 });

  const row = db.prepare("SELECT id, name FROM places WHERE place_key = 'ChIJ-test-cafe'").get();
  assert.equal(row.name, "Tên Mới Giả");
  assert.equal(row.id, idBefore); // same id, so reviews and favorites stay linked
  db.close();
});

test("AC-18: the command imports a file given at run time", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gotogether-import-"));
  const dbFile = path.join(dir, "test.sqlite");
  const file = path.join(dir, "places.json");
  fs.writeFileSync(file, JSON.stringify(RECORDS), "utf8");
  const db = openDatabase(dbFile);
  migrate(db);
  seedIfEmpty(db);
  db.close();

  const run = spawnSync(process.execPath, ["src/db/importPlaces.js", file], {
    cwd: SERVER_DIR,
    env: { ...process.env, NODE_ENV: "test", DATABASE_PATH: dbFile },
    encoding: "utf8",
  });

  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /inserted 3/);
  const check = openDatabase(dbFile);
  assert.equal(check.prepare("SELECT COUNT(*) AS n FROM places WHERE place_key IS NOT NULL").get().n, 3);
  check.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
