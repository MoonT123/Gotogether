// Mục "Gợi ý từ AI" và lỗi trang trắng: build vẫn thành công khi code dùng biến không tồn tại,
// nên phải vẽ thử từng trang thì mới phát hiện được.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const root = path.resolve(import.meta.dirname, "..");
let vite;
before(async () => {
  vite = await createServer({ root, logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, ws: false } });
});
after(() => vite.close());
const page = async (name) => (await vite.ssrLoadModule(`/src/pages/${name}.jsx`)).default;

const common = { favorites: [], favoritePlaces: [], isFavorite: () => false, onToggleFavorite() {}, notify() {} };
const place = { id: 1, name: "Quán Thử", cat: "Restaurants", city: "Ho Chi Minh City", area: "Quận 1", rating: 4.5, n: 12,
  min: 50, max: 0, hours: "08:00 – 20:00", desc: "", addr: "1 Đường Giả", lat: 10.7, lng: 106.7, sourceId: "x" };

test("the place page renders for a guest and a user, with the shared reviews", async () => {
  const DetailPage = await page("DetailPage");
  for (const user of [null, { id: 1, name: "An", role: "user" }]) {
    const html = renderToString(createElement(DetailPage, { ...common, place, user, isFavorite: false, isPlaceFavorite: () => false }));
    assert.match(html, /Quán Thử/);
    assert.match(html, /12 lượt đánh giá/);
    assert.match(html, /từ 50k ₫ mỗi người/);
    assert.equal((html.match(/Đánh giá và nhận xét/g) ?? []).length, 1);
    assert.doesNotMatch(html, /<textarea/); // form chỉ hiện sau khi đã tải xong review và biết người dùng được viết
  }
});

test("the other pages render too, and Home never shows invented places", async () => {
  for (const name of ["HomePage", "ExplorePage", "FavoritesPage", "DateIdeasPage", "ProfilePage", "LoginPage"]) {
    const Page = await page(name);
    const html = renderToString(createElement(Page, { ...common, user: { id: 1, name: "An", email: "a@example.com" }, initialFilters: {} }));
    assert.ok(html.length > 200, name);
    if (name === "HomePage") assert.doesNotMatch(html, /Đường mẫu|Dữ liệu địa điểm mẫu|Lantern &amp; Basil/);
  }
});

test("every choice offered is known by the model and has enough places near the default location", async () => {
  const { VENUE_OPTIONS, PREFERENCE_OPTIONS } = await vite.ssrLoadModule("/src/data/recommendOptions.js");
  const models = path.resolve(root, "../ml/models/recommender");
  const version = fs.readdirSync(models).sort().at(-1);
  // Cùng quy tắc với ml/app/serving.py: sở thích là đặc trưng "venue:..." hoặc "tag:...".
  const { names } = JSON.parse(fs.readFileSync(path.join(models, version, "vocabulary.json"), "utf8"));
  const known = names.filter((n) => /^(venue|tag):/.test(n)).map((n) => n.split(":")[1]);
  const places = JSON.parse(fs.readFileSync(path.join(models, version, "places.json"), "utf8"));
  const km = (p) => Math.hypot((p.lat - 10.7765) * 111.2, (p.lng - 106.7009) * 109.2); // đủ đúng ở cự ly vài km
  const near = places.filter((p) => km(p) <= 5);
  assert.ok(PREFERENCE_OPTIONS.length >= 5);
  for (const { value } of PREFERENCE_OPTIONS) {
    assert.ok(known.includes(value), value);
    assert.ok(near.filter((p) => p.tags.includes(value)).length >= 10, `too few places: ${value}`);
  }
  for (const { value } of VENUE_OPTIONS) {
    assert.ok(value === "" || near.filter((p) => p.venue === value).length >= 10, `too few places: ${value}`);
  }
});
