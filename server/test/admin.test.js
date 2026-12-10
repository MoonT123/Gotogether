import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers.js";

const { openDatabase } = await import("../src/config/db.js");
const { migrate } = await import("../src/db/schema.js");
const { ensureAdmin } = await import("../src/db/seed.js");

const role = (db, email) => db.prepare("SELECT role, password_hash FROM users WHERE email = ?").get(email);

test("ensureAdmin creates a missing admin but never promotes an account that already exists", async () => {
  const db = openDatabase(":memory:");
  migrate(db);
  try {
   
    db.prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)").run("Squatter", "boss@example.com", "scrypt$squatter");

    assert.equal(await ensureAdmin(db, { email: "Boss@Example.com", password: "a-long-admin-password" }), false);
    assert.deepEqual({ ...role(db, "boss@example.com") }, { role: "user", password_hash: "scrypt$squatter" });

    assert.equal(await ensureAdmin(db, { email: "Chief@Example.com", password: "a-long-admin-password" }), true);
    assert.equal(role(db, "chief@example.com").role, "admin");
    assert.equal(await ensureAdmin(db, { email: "chief@example.com", password: "a-long-admin-password" }), false);

    assert.equal(await ensureAdmin(db, { email: "", password: "" }), false);
  } finally {
    db.close();
  }
});
