import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.js";

let t;
before(async () => { t = await startServer(); });
after(() => t.close());

test("health check and JSON 404", async () => {
  const health = await t.api("GET", "/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.success, true);

  const missing = await t.api("GET", "/api/nope");
  assert.equal(missing.status, 404);
  assert.equal(missing.body.success, false);
});

test("malformed JSON returns 400, not 500", async () => {
  const res = await t.api("POST", "/api/auth/login", { rawBody: "{bad json" });
  assert.equal(res.status, 400);
  assert.match(res.body.message, /Malformed JSON/);
});

test("CORS only allows the configured client origin", async () => {
  const allowed = await t.api("GET", "/api/health", { headers: { Origin: "http://localhost:5173" } });
  assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173");
  const denied = await t.api("GET", "/api/health", { headers: { Origin: "http://evil.example" } });
  assert.equal(denied.headers.get("access-control-allow-origin"), null);
});

test("lists all 12 sample places with pagination meta", async () => {
  const res = await t.api("GET", "/api/places");
  assert.equal(res.status, 200);
  assert.equal(res.body.data.length, 12);
  assert.equal(res.body.meta.total, 12);
  assert.equal(res.body.meta.totalPages, 1);
  const honey = res.body.data.find((p) => p.name === "The Honey Window");
  assert.equal(honey.category, "Coffee Shops");
  assert.equal(honey.rating, 4.8);
  assert.equal(honey.reviewCount, 412);
  assert.equal(honey.priceMin, 45000);
  assert.equal(honey.isFavorite, false);
});

test("filters: text search, city, category, price, rating", async () => {
  const q = await t.api("GET", "/api/places?q=honey");
  assert.deepEqual(q.body.data.map((p) => p.name), ["The Honey Window"]);

  const byArea = await t.api("GET", "/api/places?q=tay%20ho");
  assert.equal(byArea.body.data.length, 1);

  const city = await t.api("GET", "/api/places?city=Da%20Lat");
  assert.equal(city.body.meta.total, 2);

  const cats = await t.api("GET", "/api/places?category=Cinemas,Restaurants");
  assert.equal(cats.body.meta.total, 4);
  const catsRepeated = await t.api("GET", "/api/places?category=Cinemas&category=Restaurants");
  assert.equal(catsRepeated.body.meta.total, 4);

  const low = await t.api("GET", "/api/places?price=low");
  assert.ok(low.body.data.every((p) => p.priceMin < 100000));
  const high = await t.api("GET", "/api/places?price=high");
  assert.ok(high.body.data.every((p) => p.priceMin > 200000));
  assert.equal(low.body.meta.total + (await t.api("GET", "/api/places?price=mid")).body.meta.total + high.body.meta.total, 12);

  const rated = await t.api("GET", "/api/places?minRating=4.8");
  assert.deepEqual(rated.body.data.map((p) => p.rating).sort(), [4.8, 4.8, 4.9]);

  const combined = await t.api("GET", "/api/places?city=Hanoi&category=Cinemas&minRating=4.5");
  assert.deepEqual(combined.body.data.map((p) => p.name), ["Starlight Rooftop Screen"]);

  const blank = await t.api("GET", "/api/places?q=&city=&price=&minRating=");
  assert.equal(blank.body.meta.total, 12);
});

test("LIKE wildcards in the search text are treated literally", async () => {
  const res = await t.api("GET", "/api/places?q=%25");
  assert.equal(res.body.meta.total, 0);
});

test("sorting and pagination", async () => {
  const popular = await t.api("GET", "/api/places?sort=popular");
  assert.equal(popular.body.data[0].name, "Cloud Nine Fun Park"); // 940 reviews
  const rating = await t.api("GET", "/api/places?sort=rating");
  assert.equal(rating.body.data[0].name, "Pine Hill Picnic"); // 4.9
  const cheap = await t.api("GET", "/api/places?sort=price_asc");
  assert.equal(cheap.body.data[0].name, "Riverside Bike Loop"); // free

  const page2 = await t.api("GET", "/api/places?limit=5&page=2");
  assert.equal(page2.body.data.length, 5);
  assert.equal(page2.body.meta.totalPages, 3);
  const page3 = await t.api("GET", "/api/places?limit=5&page=3");
  assert.equal(page3.body.data.length, 2);
});

test("invalid query values are rejected with 400", async () => {
  for (const qs of ["sort=banana", "price=cheap", "minRating=9", "limit=1000", "page=0"]) {
    const res = await t.api("GET", `/api/places?${qs}`);
    assert.equal(res.status, 400, qs);
    assert.equal(res.body.success, false);
    assert.ok(Array.isArray(res.body.errors));
  }
});

test("featured places are the top rated ones", async () => {
  const res = await t.api("GET", "/api/places/featured");
  assert.equal(res.body.data.length, 4);
  assert.equal(res.body.data[0].name, "Pine Hill Picnic");
});

test("place detail: found, bad id, missing", async () => {
  const ok = await t.api("GET", "/api/places/1");
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.openingHours, "07:30 – 22:30");
  assert.match(ok.body.data.address, /Sample Lane/);

  assert.equal((await t.api("GET", "/api/places/abc")).status, 400);
  assert.equal((await t.api("GET", "/api/places/0")).status, 400);
  assert.equal((await t.api("GET", "/api/places/9999")).status, 404);
});

test("categories with counts and cities", async () => {
  const cats = await t.api("GET", "/api/categories");
  assert.equal(cats.body.data.length, 6);
  assert.deepEqual(cats.body.data[0], { id: 1, name: "Restaurants", placeCount: 2 });
  const cities = await t.api("GET", "/api/cities");
  assert.deepEqual(cities.body.data.map((c) => c.name), ["Da Lat", "Da Nang", "Hanoi", "Ho Chi Minh City"]);
});

test("date ideas come with their stops", async () => {
  const list = await t.api("GET", "/api/date-ideas");
  assert.equal(list.body.data.length, 4);
  const first = list.body.data[0];
  assert.equal(first.title, "Slow Sunday in Saigon");
  assert.deepEqual(first.stops.map((s) => [s.time, s.place.name]), [
    ["09:00", "The Honey Window"], ["16:00", "Riverside Bike Loop"], ["19:30", "Moonbeam Cinema"],
  ]);
  assert.equal((await t.api("GET", "/api/date-ideas/2")).body.data.stops.length, 3);
  assert.equal((await t.api("GET", "/api/date-ideas/99")).status, 404);
});
