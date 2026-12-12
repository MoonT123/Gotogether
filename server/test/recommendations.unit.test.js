// Test thêm cho spec 004 (KHÔNG khoá; analysis AN-4, AN-5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { startMlApp, importPlaces, exportRecord, mlItem, fakeMl, json, BASE } from "./support/mlApp.js";

const { signToken } = await import("../src/utils/token.js");
const { default: config } = await import("../src/config/env.js");

const { openDatabase, migrate, seedIfEmpty } = await import("./support/mlApp.js");

const A = exportRecord("ChIJ-unit-A", { km: 0.5 });

test("T-16: import on an unseeded database refuses instead of blocking the sample seed", () => {
  const db = openDatabase(":memory:");
  migrate(db);

  assert.throws(() => importPlaces(db, [A]), /seed the database first/);
  assert.equal(seedIfEmpty(db), true); // the sample data can still be seeded afterwards
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM date_ideas").get().n, 4);
  db.close();
});
const B = exportRecord("ChIJ-unit-B", { km: 1.0, venue: "café" });

test("AN-4: a signed-in user sees isFavorite on recommended places", async () => {
  const ml = fakeMl(() => json(200, { model_version: "v", strategy: "model", items: [mlItem(A, 0.5), mlItem(B, 1.0)] }));
  const s = await startMlApp({ fetchImpl: ml.fetchImpl });
  try {
    importPlaces(s.db, [A, B]);
    const user = s.db.prepare("INSERT INTO users (name, email, password_hash) VALUES ('U', 'u@example.invalid', 'x') RETURNING id, token_version").get();
    const placeA = s.db.prepare("SELECT id FROM places WHERE place_key = ?").get(A.place_key).id;
    s.db.prepare("INSERT INTO favorites (user_id, place_id) VALUES (?, ?)").run(user.id, placeA);
    const token = signToken({ sub: String(user.id), tv: user.token_version }, config.jwtSecret, 3600);

    const res = await fetch(`${s.url}/api/recommendations?lat=${BASE.lat}&lng=${BASE.lng}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.deepEqual(body.data.map((p) => [p.placeKey, p.isFavorite]), [[A.place_key, true], [B.place_key, false]]);
  } finally {
    await s.close();
  }
});

test("AN-5: similar rejects k and radius_km outside the limits without calling the ML API", async () => {
  const ml = fakeMl(() => json(200, { model_version: "v", strategy: "model", items: [] }));
  const s = await startMlApp({ fetchImpl: ml.fetchImpl });
  try {
    importPlaces(s.db, [A]);
    const id = s.db.prepare("SELECT id FROM places WHERE place_key = ?").get(A.place_key).id;
    for (const q of ["k=0", "k=51", "radius_km=0", "radius_km=25", "k=abc"]) {
      const res = await s.api("GET", `/api/places/${id}/similar?${q}`);
      assert.equal(res.status, 400, q);
    }
    assert.equal(ml.calls.length, 0);
    assert.equal((await s.api("GET", "/api/places/999999/similar")).status, 404);
  } finally {
    await s.close();
  }
});
