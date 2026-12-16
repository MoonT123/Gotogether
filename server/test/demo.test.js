// Spec demo: dữ liệu admin sửa không mất khi khởi động lại, mục "Loved on GoTogether", form admin,
// và một địa chỉ duy nhất cho cả giao diện lẫn API.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startServer } from "./helpers.js";

const { loadCatalogueIfEmpty } = await import("../src/db/loadCatalogue.js");
const { createApp } = await import("../src/app.js");

let t;
let admin;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "gotogether-demo-"));
before(async () => { t = await startServer(); admin = await t.adminToken(); });
after(async () => { await t.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

let n = 0;
/** Quán mới chưa có review nào. */
async function newPlace(extra = {}) {
  n += 1;
  const res = await t.api("POST", "/api/places", { token: admin, body: {
    name: `Quán thử ${n}`, category: "Coffee Shops", city: "Hue", area: "A", address: "1 Đường Giả",
    description: "Thử.", openingHours: "08:00 – 20:00", priceMin: 1000, priceMax: 2000, ...extra } });
  assert.equal(res.status, 201, res.text);
  return res.body.data;
}
async function review(place, ratings) {
  for (const rating of ratings) {
    const { token } = await t.newUser();
    const res = await t.api("POST", `/api/places/${place.id}/reviews`, { token, body: { rating, comment: "Thử." } });
    assert.equal(res.status, 201, res.text);
  }
}
const loved = async (limit = 20) => (await t.api("GET", `/api/places/loved?limit=${limit}`)).body.data;

test("AC-4: a place appears in loved with 2 good app reviews, not with 1", async () => {
  const place = await newPlace();
  await review(place, [5]);
  assert.equal((await loved()).some((p) => p.id === place.id), false);
  await review(place, [5]);
  const item = (await loved()).find((p) => p.id === place.id);
  assert.equal(item.appRating, 5);
  assert.equal(item.appReviewCount, 2);
});

test("AC-5: 10 reviews averaging 4.8 rank above 2 reviews of 5 stars", async () => {
  const x = await newPlace();
  const y = await newPlace();
  await review(x, [5, 5]);
  await review(y, [5, 5, 5, 5, 5, 5, 5, 5, 4, 4]);
  const ids = (await loved()).map((p) => p.id);
  assert.ok(ids.indexOf(y.id) >= 0 && ids.indexOf(y.id) < ids.indexOf(x.id), ids.join());
});

test("FR-3: badly rated places and Google ratings alone are never loved; limit is checked", async () => {
  const bad = await newPlace();
  await review(bad, [1, 2, 5]);
  const items = await loved();
  assert.equal(items.some((p) => p.id === bad.id), false);
  assert.ok(items.every((p) => p.appReviewCount >= 2)); // 12 quán mẫu có điểm sẵn nhưng chưa ai review trong app
  assert.equal((await loved(1)).length, 1);
  assert.equal((await t.api("GET", "/api/places/loved?limit=0")).status, 400);
});

const CSV = [
  "place_key,name,venue,zone,address,category,cuisine_tags,dietary_tags,complete_address,open_hours,rating,review_count,latitude,longitude",
  "key-a,Quán A,café,Z1,1 Đường Giả,Quán cà phê,,,,,4.5,10,10.77,106.7",
  "key-b,Quán B,restaurant,Z1,2 Đường Giả,Nhà hàng,,,,,4.0,20,10.78,106.7",
].join("\n");

test("AC-6: a restart keeps the admin's edits and deletions", async () => {
  const file = path.join(tmp, "catalogue.csv");
  fs.writeFileSync(file, CSV);
  assert.equal(loadCatalogueIfEmpty(t.db, file).inserted, 2); // lần khởi động đầu

  const id = (key) => t.db.prepare("SELECT id FROM places WHERE place_key = ?").get(key)?.id;
  const a = id("key-a");
  assert.equal((await t.api("PATCH", `/api/places/${a}`, { token: admin, body: { name: "Tên admin sửa" } })).status, 200);
  assert.equal((await t.api("DELETE", `/api/places/${id("key-b")}`, { token: admin })).status, 204);

  assert.equal(loadCatalogueIfEmpty(t.db, file), null); // khởi động lại
  assert.equal((await t.api("GET", `/api/places/${a}`)).body.data.name, "Tên admin sửa");
  assert.equal(id("key-b"), undefined);
});

test("AC-6: the server start uses loadCatalogueIfEmpty, not a direct import", () => {
  const source = fs.readFileSync(path.resolve(import.meta.dirname, "../src/server.js"), "utf8");
  assert.match(source, /loadCatalogueIfEmpty\(/);
  assert.doesNotMatch(source, /importCatalogue\(/);
});

test("AC-8: the admin can set only the minimum or only the maximum price", async () => {
  const add = t.db.prepare(`INSERT INTO places (name, category_id, city, area, address, seed_rating, seed_reviews)
    VALUES (?, 1, 'Hue', 'A', 'B', 0, 0)`);
  const min = Number(add.run("Không giá 1").lastInsertRowid);
  const max = Number(add.run("Không giá 2").lastInsertRowid);
  const a = await t.api("PATCH", `/api/places/${min}`, { token: admin, body: { priceMin: 50000 } });
  assert.deepEqual([a.status, a.body.data?.priceMin, a.body.data?.priceMax], [200, 50000, null]);
  const b = await t.api("PATCH", `/api/places/${max}`, { token: admin, body: { priceMax: 50000 } });
  assert.deepEqual([b.status, b.body.data?.priceMin, b.body.data?.priceMax], [200, null, 50000]);
  // luật cũ vẫn đúng khi có cả hai
  assert.equal((await t.api("PATCH", `/api/places/${min}`, { token: admin, body: { priceMax: 10 } })).status, 400);
});

test("FR-6: coordinates are optional on create and edit, but come in pairs and within range", async () => {
  const place = await newPlace({ lat: 10.77, lng: 106.7 });
  assert.deepEqual([place.lat, place.lng], [10.77, 106.7]);
  const plain = await newPlace();
  assert.deepEqual([plain.lat, plain.lng], [null, null]);
  const patch = (body) => t.api("PATCH", `/api/places/${plain.id}`, { token: admin, body });
  assert.equal((await patch({ lat: 10.77 })).status, 400); // quán chưa có lng
  assert.equal((await patch({ lat: 95, lng: 106.7 })).status, 400);
  assert.equal((await patch({ lat: 10.5, lng: 106.5 })).status, 200);
  assert.equal((await patch({ lat: 10.6 })).body.data.lat, 10.6); // đã có đủ cặp thì sửa một số cũng được
});

test("FR-7: one address serves the page, its files and the API", async () => {
  const dist = path.join(tmp, "dist");
  fs.mkdirSync(path.join(dist, "assets"), { recursive: true });
  fs.writeFileSync(path.join(dist, "index.html"), "<!doctype html><title>GoTogether</title>");
  fs.writeFileSync(path.join(dist, "assets", "app-abc123.js"), "1");
  const server = createApp({ db: t.db, clientDist: dist }).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const get = (p) => fetch(`http://127.0.0.1:${server.address().port}${p}`);
  try {
    const page = await get("/");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /GoTogether/);
    const csp = page.headers.get("content-security-policy");
    assert.match(csp, /script-src 'self'/);
    assert.match(csp, /vietmap\.vn/); // bản đồ phải tải được
    assert.match(csp, /accounts\.google\.com/); // đăng nhập Google phải tải được
    assert.doesNotMatch(csp, /script-src[^;]*'unsafe-(inline|eval)'/);
    assert.notEqual(page.headers.get("referrer-policy"), "no-referrer"); // key bản đồ giới hạn theo domain
    assert.match(page.headers.get("cache-control"), /no-cache/); // bản deploy mới phải hiện ngay

    const asset = await get("/assets/app-abc123.js");
    assert.match(asset.headers.get("cache-control"), /immutable/);

    const apiRes = await get("/api/health");
    assert.equal((await apiRes.json()).success, true);
    assert.match(apiRes.headers.get("content-security-policy"), /default-src 'none'/); // API giữ luật cũ
    assert.equal((await get("/api/khong-co")).status, 404);
    for (const secret of ["/.env", "/../.env", "/%2e%2e/%2e%2e/package.json"]) assert.equal((await get(secret)).status, 404, secret);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
