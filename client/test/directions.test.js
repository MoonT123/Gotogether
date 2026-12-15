// Test các hàm thuần của phần bản đồ (FR-4, FR-5, FR-8). ĐÃ KHOÁ. Chạy: npm test (trong client/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { askPosition, hasPosition, lineBounds, routeSummary, stepDistance } from "../src/services/directions.js";

test("FR-4: only a place with both coordinates has a position", () => {
  assert.equal(hasPosition({ lat: 10.7, lng: 106.7 }), true);
  assert.equal(hasPosition({ lat: 0, lng: 0 }), true);
  assert.equal(hasPosition({ lat: null, lng: null }), false);
  assert.equal(hasPosition({ lat: 10.7 }), false);
});

test("FR-8: summary shows km and minutes by motorbike", () => {
  assert.equal(routeSummary({ distanceKm: 2.4, durationMin: 8 }), "2.4 km · 8 min by motorbike");
});

test("FR-8: step distances are readable", () => {
  assert.equal(stepDistance(300), "300 m");
  assert.equal(stepDistance(1250), "1.3 km");
  assert.equal(stepDistance(0), "");
});

test("FR-8: bounds cover every point of the line as [lng, lat] corners", () => {
  const line = { type: "LineString", coordinates: [[106.7, 10.8], [106.6, 10.75], [106.65, 10.9]] };
  assert.deepEqual(lineBounds(line), [[106.6, 10.75], [106.7, 10.9]]);
});

test("FR-5: an allowed position becomes {lat, lng}, with a 10 s limit", async () => {
  let options;
  const geolocation = { getCurrentPosition: (ok, _fail, o) => { options = o; ok({ coords: { latitude: 10.7, longitude: 106.6 } }); } };
  assert.deepEqual(await askPosition(geolocation), { lat: 10.7, lng: 106.6 });
  assert.equal(options.timeout, 10_000);
});

test("FR-5: refused, unavailable, timed out and unsupported each give a clear message", async () => {
  const failing = (code) => ({ getCurrentPosition: (_ok, fail) => fail({ code, message: "raw browser text" }) });
  await assert.rejects(askPosition(failing(1)), /allow location access/i);
  await assert.rejects(askPosition(failing(2)), /could not find your location/i);
  await assert.rejects(askPosition(failing(3)), /took too long/i);
  await assert.rejects(askPosition(undefined), /does not support/i);
});
