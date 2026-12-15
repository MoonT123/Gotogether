// Acceptance test cho chỉ đường: AC-1..AC-4. ĐÃ KHOÁ: không sửa để code pass.
// Chạy offline: DB trong RAM, fetch giả, key giả (NFR-4).
// dotenv không ghi đè biến đã có, nên đặt key giả ở đây thì key thật trong server/.env không lọt vào test.
import { test } from "node:test";
import assert from "node:assert/strict";

const KEY = "fake-services-key-123";
process.env.VIETMAP_SERVICES_KEY = KEY;
process.env.VIETMAP_TIMEOUT_MS = "100";
const { startMlApp, importPlaces, exportRecord, fakeMl, json, neverAnswers } = await import("./support/mlApp.js");

const PLACE = exportRecord("ChIJ-route", { km: 1 });
const FROM = "10.7725,106.6981";
const DOWN = "Directions are unavailable right now";
const LINE = { type: "LineString", coordinates: [[106.6981, 10.7725], [106.699, 10.775], [PLACE.lng, PLACE.lat]] };

const routeBody = (over = {}) => ({
  code: "OK",
  messages: null,
  paths: [{
    distance: 2360, time: 421_000, points: LINE,
    instructions: [
      { text: "Rẽ trái vào Lê Lợi", distance: 300.4, time: 60_000, sign: -2, street_name: "Lê Lợi" },
      { text: "Đến nơi", distance: 0, time: 0, sign: 4, street_name: "" },
    ],
    ...over,
  }],
});

async function withApp(handler, run) {
  const vietmap = fakeMl(handler);
  const app = await startMlApp({ fetchImpl: vietmap.fetchImpl });
  try {
    importPlaces(app.db, [PLACE]);
    const { id } = app.db.prepare("SELECT id FROM places WHERE place_key = ?").get(PLACE.place_key);
    const sampleId = app.db.prepare("SELECT id FROM places WHERE lat IS NULL LIMIT 1").get().id;
    await run({ ...app, id, sampleId, calls: vietmap.calls });
  } finally {
    await app.close();
  }
}

test("AC-1: a route comes back in km and minutes with the line and the steps", () =>
  withApp(() => json(200, routeBody()), async ({ api, id, calls }) => {
    const res = await api("GET", `/api/places/${id}/route?from=${FROM}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      success: true,
      data: {
        distanceKm: 2.4, // 2360 m, làm tròn 0.1
        durationMin: 8, // 421 s = 7.02 phút, làm tròn lên
        line: LINE,
        steps: [
          { text: "Rẽ trái vào Lê Lợi", distanceM: 300 },
          { text: "Đến nơi", distanceM: 0 },
        ],
      },
    });

    assert.equal(calls.length, 1);
    const url = new URL(calls[0].url);
    assert.equal(url.origin + url.pathname, "https://maps.vietmap.vn/api/route/v4");
    assert.deepEqual(url.searchParams.getAll("point"), [FROM, `${PLACE.lat},${PLACE.lng}`]);
    assert.equal(url.searchParams.get("vehicle"), "motorcycle");
    assert.equal(url.searchParams.get("points_encoded"), "false");
    assert.equal(url.searchParams.get("apikey"), KEY);
  }));

test("AC-1: a very short ride is at least 1 minute", () =>
  withApp(() => json(200, routeBody({ distance: 20, time: 0 })), async ({ api, id }) => {
    const { body } = await api("GET", `/api/places/${id}/route?from=${FROM}`);
    assert.equal(body.data.durationMin, 1);
    assert.equal(body.data.distanceKm, 0);
  }));

test("AC-2: a missing or invalid start point answers 400 without calling Vietmap", () =>
  withApp(() => json(200, routeBody()), async ({ api, id, calls }) => {
    const bad = ["", "?from=", "?from=abc", "?from=10.7", "?from=10.7,", "?from=,106.7", "?from=10.7,106.7,5",
      "?from=91,106.7", "?from=10.7,181", "?from=10.7,abc", "?from=Infinity,106.7", `?from=${FROM}&from=${FROM}`];
    for (const query of bad) {
      const res = await api("GET", `/api/places/${id}/route${query}`);
      assert.equal(res.status, 400, query);
      assert.equal(res.body.success, false, query);
      assert.equal(res.body.code, "VALIDATION_ERROR", query);
      assert.equal(res.body.errors[0].field, "from", query);
    }
    assert.equal(calls.length, 0);
  }));

test("AC-3: unknown place 404, place without coordinates 422, neither calls Vietmap", () =>
  withApp(() => json(200, routeBody()), async ({ api, sampleId, calls }) => {
    assert.equal((await api("GET", `/api/places/999999/route?from=${FROM}`)).status, 404);
    const res = await api("GET", `/api/places/${sampleId}/route?from=${FROM}`);
    assert.equal(res.status, 422);
    assert.equal(res.body.code, "NO_POSITION");
    assert.equal(res.body.message, "This place has no exact position");
    assert.equal(calls.length, 0);
  }));

test("AC-3: no route found answers 422 with its own message", () =>
  withApp(() => json(200, { code: "ZERO_RESULTS", messages: "raw vietmap text", paths: [] }), async ({ api, id }) => {
    const res = await api("GET", `/api/places/${id}/route?from=${FROM}`);
    assert.equal(res.status, 422);
    assert.equal(res.body.code, "NO_ROUTE");
    assert.equal(res.body.message, "No motorbike route was found to this place.");
  }));

const RAW = `raw vietmap text ${KEY}`;
const failures = {
  "timeout": neverAnswers,
  "network error": () => { throw new TypeError(`fetch failed ${RAW}`); },
  "HTTP 500": () => new Response(RAW, { status: 500 }),
  "HTTP 400": () => json(400, { code: "INVALID_REQUEST", messages: RAW }),
  "HTTP 401 with an empty body": () => new Response("", { status: 401 }),
  "HTTP 423 quota as plain text": () => new Response(RAW, { status: 423 }),
  "HTTP 429": () => new Response(RAW, { status: 429 }),
  "HTTP 200 with a quota code": () => json(200, { code: "OVER_DAILY_LIMIT", messages: RAW, paths: [] }),
  "HTTP 200 that is not JSON": () => new Response(`<html>${RAW}`, { status: 200 }),
  "HTTP 200 without a path": () => json(200, { code: "OK", paths: [] }),
  "HTTP 200 with a malformed path": () => json(200, routeBody({ points: "encoded-string" })),
};
for (const [name, handler] of Object.entries(failures)) {
  test(`AC-4: Vietmap failure (${name}) answers 503 and leaks nothing`, { timeout: 5000 }, () =>
    withApp(handler, async ({ api, id }) => {
      const res = await api("GET", `/api/places/${id}/route?from=${FROM}`);
      assert.equal(res.status, 503);
      assert.deepEqual(res.body, { success: false, message: DOWN, code: "DIRECTIONS_UNAVAILABLE" });
    }));
}
