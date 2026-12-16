// Favorite, review và lịch hẹn phải nằm trong tài khoản (database), không nằm trong trình duyệt.
// Phần này từng bị mất khi ghép code từ file zip; các test dưới đây sẽ báo đỏ nếu nó bị đè mất lần nữa.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k),
};
let calls = [];
let answer;
globalThis.fetch = async (url, init = {}) => {
  calls.push(`${init.method ?? "GET"} ${url}`);
  return new Response(JSON.stringify(answer), { status: 200 });
};
beforeEach(() => { calls = []; store.clear(); });

const { fetchFavorites, addFavoritePlace, removeFavoritePlace } = await import("../src/services/favoritesService.js");
const { canReview } = await import("../src/services/reviewRules.js");

test("favorites are read from and written to the account, not the browser", async () => {
  answer = { success: true, data: [{ id: 7, name: "Quán", category: "Coffee Shops", reviewCount: 3, rating: 4.5 }] };
  const places = await fetchFavorites();
  assert.equal(places[0].id, 7);
  assert.equal(places[0].cat, "Coffee Shops"); // đã đổi sang dạng PlaceCard cần
  await addFavoritePlace(7);
  await removeFavoritePlace(7);
  assert.deepEqual(calls, ["GET /api/favorites?limit=100", "PUT /api/favorites/7", "DELETE /api/favorites/7"]);
  assert.equal(store.size, 0);
});

test("only a signed-in user without a review yet may post one", () => {
  const user = { id: 1, role: "user" };
  const mine = { id: 9, author: { id: 1 } };
  const other = { id: 8, author: { id: 2 } };
  assert.equal(canReview(null, []), false); // khách
  assert.equal(canReview({ id: 3, role: "admin" }, []), false); // backend trả 403 cho admin
  assert.equal(canReview(user, [other]), true);
  assert.equal(canReview(user, [other, mine]), false);
});

test("no page keeps reviews or favorites in browser storage", () => {
  const src = path.resolve(import.meta.dirname, "../src");
  const files = fs.readdirSync(src, { recursive: true }).filter((f) => /\.jsx?$/.test(f));
  const found = files.filter((f) => /reviews_v2|favorites_v2/.test(fs.readFileSync(path.join(src, f), "utf8")));
  assert.deepEqual(found, []);
  const all = files.map((f) => fs.readFileSync(path.join(src, f), "utf8")).join("\n");
  for (const fn of ["postReview(", "updateReview(", "deleteReview(", "saveDateIdea(", "useFavorites(user)"]) {
    assert.ok(all.includes(fn), `${fn} is not used by any page`);
  }
});
