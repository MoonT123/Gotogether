// This subprocess must use real production configuration with NODE_ENV unset.
// Never import helpers.js here: that helper intentionally selects test mode.
import assert from "node:assert/strict";
import { once } from "node:events";
import config from "../../src/config/env.js";
import { openDatabase } from "../../src/config/db.js";
import { migrate } from "../../src/db/schema.js";
import { seedIfEmpty } from "../../src/db/seed.js";
import { createApp } from "../../src/app.js";

assert.equal(config.isProduction, true);
assert.equal(config.databasePath, ":memory:");
const db = openDatabase(":memory:");
let server;
try {
  migrate(db);
  seedIfEmpty(db);
  server = createApp({ db }).listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  async function post(path, body) {
    const res = await fetch(base + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  }
  const email = "production-fixture@example.com";
  const password = "test-fixture-password-004";
  const registered = await post("/api/auth/register", {
    name: "Production Fixture", email, password, confirmPassword: password,
  });
  assert.equal(registered.status, 201);
  const known = await post("/api/auth/forgot-password", { email });
  const unknown = await post("/api/auth/forgot-password", { email: "unknown-fixture@example.com" });
  assert.equal(unknown.status, 200);
  assert.equal(typeof known.body.data?.message, "string");
  assert.equal(typeof unknown.body.data?.message, "string");
  // Report actual response keys, not hardcoded expectations. Do not print any token values.
  console.log("RESULT " + JSON.stringify({
    isProduction: config.isProduction,
    knownStatus: known.status,
    knownKeys: Object.keys(known.body.data).sort(),
    unknownKeys: Object.keys(unknown.body.data).sort(),
    sameMessage: known.body.data.message === unknown.body.data.message,
  }));
} finally {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  db.close();
}
