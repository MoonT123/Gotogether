// Acceptance test for spec 004: AC-17 (migration V2 keeps every row; FR-12, plan D-B1/D-B2).
// LOCKED after QA approval (step 7). Do not edit to make code pass.
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase, migrate, MIGRATIONS, seedIfEmpty } from "./support/mlApp.js";

const count = (db, table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
const TABLES = ["places", "reviews", "favorites", "date_ideas", "date_idea_stops", "categories", "users"];

function v1DatabaseWithData() {
  const db = openDatabase(":memory:");
  db.exec(MIGRATIONS[0]); // only V1, as on a teammate's existing database
  db.exec("PRAGMA user_version = 1");
  seedIfEmpty(db);
  const userId = Number(
    db.prepare("INSERT INTO users (name, email, password_hash) VALUES ('Test', 'test@example.invalid', 'x')").run()
      .lastInsertRowid
  );
  db.prepare("INSERT INTO reviews (place_id, user_id, rating, comment) VALUES (1, ?, 5, 'ngon')").run(userId);
  db.prepare("INSERT INTO favorites (user_id, place_id) VALUES (?, 2)").run(userId);
  return db;
}

test("AC-17: migration V2 keeps every place, review, favorite and date idea", () => {
  const db = v1DatabaseWithData();
  const before = Object.fromEntries(TABLES.map((t) => [t, count(db, t)]));
  const reviewBefore = db.prepare("SELECT place_id, user_id, rating, comment FROM reviews").all();
  const stopsBefore = db.prepare("SELECT idea_id, place_id, position FROM date_idea_stops ORDER BY id").all();
  assert.ok(before.places > 0 && before.reviews === 1 && before.favorites === 1 && before.date_idea_stops > 0);

  migrate(db);

  assert.equal(db.prepare("PRAGMA user_version").get().user_version, MIGRATIONS.length);
  assert.ok(MIGRATIONS.length >= 2);
  for (const t of TABLES) assert.equal(count(db, t), before[t], t);
  assert.deepEqual(db.prepare("SELECT place_id, user_id, rating, comment FROM reviews").all(), reviewBefore);
  assert.deepEqual(db.prepare("SELECT idea_id, place_id, position FROM date_idea_stops ORDER BY id").all(), stopsBefore);
  assert.equal(db.prepare("PRAGMA foreign_keys").get().foreign_keys, 1);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  db.close();
});

test("AC-17: places gains a unique place_key, lat and lng; unknown price and description may be NULL", () => {
  const db = v1DatabaseWithData();
  migrate(db);

  const columns = db.prepare("PRAGMA table_info(places)").all().map((c) => c.name);
  for (const c of ["place_key", "lat", "lng"]) assert.ok(columns.includes(c), c);

  const add = db.prepare(
    `INSERT INTO places (name, category_id, city, area, address, description, opening_hours,
                         price_min, price_max, place_key, lat, lng)
     VALUES (?, 1, 'Ho Chi Minh City', 'Hạnh Thông', '1 Đường Giả', NULL, NULL, NULL, NULL, ?, 10.77, 106.7)`
  );
  add.run("Quán Giả A", "ChIJ-test-unique");
  assert.throws(() => add.run("Quán Giả B", "ChIJ-test-unique"), /UNIQUE/);

  const row = db.prepare("SELECT * FROM places_view WHERE place_key = 'ChIJ-test-unique'").get();
  assert.equal(row.price_min, null);
  assert.equal(row.description, null);
  assert.equal(row.lat, 10.77);
  assert.equal(row.lng, 106.7);
  db.close();
});

test("AC-17: a fresh database migrates straight to the latest version", () => {
  const db = openDatabase(":memory:");
  migrate(db);
  migrate(db); // running again changes nothing

  assert.equal(db.prepare("PRAGMA user_version").get().user_version, MIGRATIONS.length);
  assert.equal(db.prepare("PRAGMA foreign_keys").get().foreign_keys, 1);
  db.close();
});
