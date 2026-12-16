// Tự cập nhật mỗi 10 giây, mục "Loved on GoTogether", "Similar places" và giá chỉ có một đầu.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
let calls = [];
let reply;
globalThis.fetch = async (url) => { calls.push(String(url)); return reply(); };
const json = (status, body) => new Response(JSON.stringify(body), { status });
beforeEach(() => { calls = []; });

const { startPolling, POLL_MS } = await import("../src/services/polling.js");
const { fetchLoved, fetchSimilar } = await import("../src/services/placeLists.js");
const { toUiPlace } = await import("../src/services/placeAdapter.js");
const { price } = await import("../src/data/places.js");
const place = (id, extra = {}) => ({ id, name: `Quán ${id}`, category: "Coffee Shops", rating: 4.6, reviewCount: 30, ...extra });

test("FR-4: polls every 10 s while visible, pauses when hidden, refreshes on return, stops", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
  let runs = 0;
  const stop = startPolling(() => { runs += 1; }, { doc });
  assert.equal(POLL_MS, 10_000);
  t.mock.timers.tick(20_000);
  assert.equal(runs, 2);
  doc.visibilityState = "hidden";
  doc.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(60_000);
  assert.equal(runs, 2);
  doc.visibilityState = "visible";
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(runs, 3);
  stop();
  t.mock.timers.tick(60_000);
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(runs, 3);
});

test("FR-3: loved places keep the normal rating and say how many app reviews they have", async () => {
  reply = () => json(200, { success: true, data: [place(1, { appRating: 5, appReviewCount: 2 })] });
  const [item] = await fetchLoved();
  assert.deepEqual(calls, ["/api/places/loved?limit=4"]);
  assert.equal(item.rating, 4.6);
  assert.equal(item.note, "♥ 5.0 từ 2 đánh giá trên GoTogether");
});

test("AC-11: similar places are asked within 10 km, at most 4", async () => {
  reply = () => json(200, { success: true, data: [place(2)], meta: { source: "ml" } });
  const items = await fetchSimilar(7);
  assert.deepEqual(calls, ["/api/places/7/similar?k=4&radius_km=10"]);
  assert.equal(items[0].cat, "Coffee Shops");
});

test("AC-11: without the ML service the list is empty and nothing throws", async () => {
  reply = () => json(200, { success: true, data: [], meta: { source: "fallback" } });
  assert.deepEqual(await fetchSimilar(7), []);
  reply = () => json(500, { success: false, message: "x" });
  assert.deepEqual(await fetchSimilar(7), []);
  reply = () => { throw new TypeError("network"); };
  assert.deepEqual(await fetchSimilar(7), []);
});

test("AC-8: a place with only one price bound shows it", () => {
  const show = (priceMin, priceMax) => price(toUiPlace(place(1, { priceMin, priceMax })));
  assert.equal(show(50000, null), "từ 50k ₫");
  assert.equal(show(null, 80000), "đến 80k ₫");
  assert.equal(show(50000, 80000), "50k – 80k ₫");
  assert.equal(show(0, 80000), "Miễn phí – 80k ₫");
  assert.equal(show(null, null), "Chưa cập nhật giá");
});

test("FR-3, FR-4, FR-8: the pages use the sections and the polling", () => {
  const read = (file) => fs.readFileSync(path.resolve(import.meta.dirname, "../src", file), "utf8");
  assert.match(read("pages/HomePage.jsx"), /<LovedPlaces/);
  assert.match(read("pages/DetailPage.jsx"), /<SimilarPlaces/);
  for (const file of ["components/PlaceReviews.jsx", "components/LovedPlaces.jsx", "admin/useAdminData.js"]) {
    assert.match(read(file), /startPolling\(/, file);
  }
});
