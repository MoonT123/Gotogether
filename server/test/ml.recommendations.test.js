// Acceptance tests for spec 004: AC-19..AC-22, AC-25 (app routes that call the ML API; FR-14..FR-16).
// LOCKED after QA approval (step 7). Do not edit to make code pass.
// Offline: an in-memory database and a fake fetch (NFR-8). No ML service, no network.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  startMlApp, importPlaces, exportRecord, mlItem, fakeMl, json, neverAnswers, BASE, ML_URL,
} from "./support/mlApp.js";

// Catalogue places north of BASE. Inside radius 3: E, A, B, D, C. F is 10 km away.
const P = {
  A: exportRecord("ChIJ-test-A", { km: 0.5, rating: 4.5, reviewCount: 100 }),
  B: exportRecord("ChIJ-test-B", { km: 1.0, venue: "café", rating: 4.8, reviewCount: 20 }),
  C: exportRecord("ChIJ-test-C", { km: 2.0, rating: 4.5, reviewCount: 300 }),
  D: exportRecord("ChIJ-test-D", { km: 1.5, venue: "café", rating: 4.5, reviewCount: 300 }),
  E: exportRecord("ChIJ-test-E", { km: 0.2, rating: null }),
  F: exportRecord("ChIJ-test-F", { km: 10, rating: 5.0, reviewCount: 10 }),
};

async function start(handler) {
  const ml = fakeMl(handler);
  const app = await startMlApp({ fetchImpl: ml.fetchImpl });
  try {
    importPlaces(app.db, Object.values(P));
  } catch (error) {
    await app.close(); // không để server treo process khi bước chuẩn bị lỗi
    throw error;
  }
  return { ...app, ml };
}

const keysOf = (body) => body.data.map((p) => p.placeKey);
const where = `lat=${BASE.lat}&lng=${BASE.lng}`;

test("AC-19: places come back in the ML order, as database places with id and distanceKm", async () => {
  const s = await start(() =>
    json(200, { model_version: "v-test", strategy: "model", items: [mlItem(P.C, 2.0), mlItem(P.A, 0.5)] })
  );
  try {
    const res = await s.api("GET", `/api/recommendations?${where}&radius_km=2.5&k=5&preferences=chay,lẩu&venue=restaurant`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.deepEqual(keysOf(res.body), ["ChIJ-test-C", "ChIJ-test-A"]);
    const ids = s.db.prepare("SELECT place_key, id FROM places WHERE place_key IN ('ChIJ-test-C','ChIJ-test-A')").all();
    const idOf = Object.fromEntries(ids.map((r) => [r.place_key, r.id]));
    assert.deepEqual(res.body.data.map((p) => p.id), [idOf["ChIJ-test-C"], idOf["ChIJ-test-A"]]);
    assert.deepEqual(res.body.data.map((p) => p.distanceKm), [2.0, 0.5]);
    assert.equal(res.body.data[0].name, P.C.name);
    assert.equal(res.body.meta.source, "ml");

    assert.equal(s.ml.calls.length, 1);
    const call = s.ml.calls[0];
    assert.equal(call.method, "POST");
    assert.equal(call.url, `${ML_URL}/v1/recommendations`);
    assert.equal(call.body.lat, BASE.lat);
    assert.equal(call.body.lng, BASE.lng);
    assert.equal(call.body.radius_km, 2.5);
    assert.equal(call.body.k, 5);
    assert.deepEqual(call.body.preferences, ["chay", "lẩu"]);
    assert.equal(call.body.venue, "restaurant");
  } finally {
    await s.close();
  }
});

test("AC-20: invalid query values answer 400 without calling the ML API", async () => {
  const s = await start(() => json(200, { model_version: "v-test", strategy: "model", items: [] }));
  try {
    for (const query of [
      `lng=${BASE.lng}`,
      `lat=abc&lng=${BASE.lng}`,
      `lat=200&lng=${BASE.lng}`,
      `${where}&k=0`,
      `${where}&k=51`,
      `${where}&radius_km=25`,
      `${where}&radius_km=0`,
    ]) {
      const res = await s.api("GET", `/api/recommendations?${query}`);
      assert.equal(res.status, 400, query);
      assert.equal(res.body.success, false, query);
      assert.equal(typeof res.body.message, "string", query);
    }
    assert.equal(s.ml.calls.length, 0);
  } finally {
    await s.close();
  }
});

const FALLBACK_ORDER = ["ChIJ-test-B", "ChIJ-test-D", "ChIJ-test-C", "ChIJ-test-A", "ChIJ-test-E"];

for (const [name, handler] of [
  ["times out", neverAnswers],
  ["answers 503", () => json(503, { detail: "model not loaded" })],
]) {
  test(`AC-21: when the ML API ${name}, the database places inside the radius come back (C17 order)`, { timeout: 5000 }, async () => {
    const s = await start(handler);
    try {
      const res = await s.api("GET", `/api/recommendations?${where}&radius_km=3&k=10&preferences=chay`);

      assert.equal(res.status, 200);
      assert.equal(res.body.meta.source, "fallback");
      // rating desc (B 4.8; D, C, A 4.5; E unrated), then review count desc (D, C 300; A 100), then distance asc (D 1.5 < C 2.0)
      assert.deepEqual(keysOf(res.body), FALLBACK_ORDER);
      assert.ok(res.body.data.every((p) => p.distanceKm <= 3));
      assert.equal(s.ml.calls.length, 1);
    } finally {
      await s.close();
    }
  });
}

test("AC-21: the fallback filters venue by its app category and returns no sample place (C22)", { timeout: 5000 }, async () => {
  const s = await start(() => json(503, { detail: "model not loaded" }));
  try {
    const res = await s.api("GET", `/api/recommendations?${where}&radius_km=20&k=50&venue=café`);

    assert.equal(res.status, 200);
    assert.equal(res.body.meta.source, "fallback");
    assert.deepEqual(keysOf(res.body), ["ChIJ-test-B", "ChIJ-test-D"]);
    assert.ok(res.body.data.every((p) => p.category === "Coffee Shops"));
  } finally {
    await s.close();
  }
});

test("AC-25: a 4xx from the ML API becomes a 400 with its message, not a fallback", async () => {
  const detail = [{ loc: ["body", "preferences"], msg: "unknown preference(s): xyz", type: "value_error" }];
  const s = await start(() => json(422, { detail }));
  try {
    const res = await s.api("GET", `/api/recommendations?${where}&preferences=xyz`);

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /unknown preference\(s\): xyz/);
  } finally {
    await s.close();
  }
});

const idOf = (db, key) => db.prepare("SELECT id FROM places WHERE place_key = ?").get(key).id;

test("AC-22: similar places of a catalogue place come back mapped, without the place itself", async () => {
  const s = await start(() =>
    json(200, { model_version: "v-test", strategy: "model", items: [mlItem(P.B, 0.5), mlItem(P.D, 1.0)] })
  );
  try {
    const res = await s.api("GET", `/api/places/${idOf(s.db, P.A.place_key)}/similar?k=3`);

    assert.equal(res.status, 200);
    assert.deepEqual(keysOf(res.body), ["ChIJ-test-B", "ChIJ-test-D"]);
    assert.equal(res.body.meta.source, "ml");
    assert.equal(s.ml.calls.length, 1);
    assert.ok(s.ml.calls[0].url.startsWith(`${ML_URL}/v1/places/${encodeURIComponent(P.A.place_key)}/similar`));
  } finally {
    await s.close();
  }
});

test("AC-22: a sample place without place_key has no similar places, and the ML API is not called", async () => {
  const s = await start(() => json(200, { model_version: "v-test", strategy: "model", items: [] }));
  try {
    const sample = s.db.prepare("SELECT id FROM places WHERE place_key IS NULL LIMIT 1").get();
    const res = await s.api("GET", `/api/places/${sample.id}/similar`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, []);
    assert.equal(s.ml.calls.length, 0);
  } finally {
    await s.close();
  }
});

test("AC-22: when the ML API is down, similar answers an empty list from the fallback", { timeout: 5000 }, async () => {
  const s = await start(() => {
    throw new TypeError("fetch failed"); // network error
  });
  try {
    const res = await s.api("GET", `/api/places/${idOf(s.db, P.A.place_key)}/similar`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, []);
    assert.equal(res.body.meta.source, "fallback");
  } finally {
    await s.close();
  }
});
