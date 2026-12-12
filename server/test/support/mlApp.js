// Helper cho các test spec 004 (không khoá). Không dùng test/helpers.js của nhóm (đang hỏng, E-9).
//
// config/env.js đọc biến môi trường LÚC IMPORT, và import tĩnh trong ESM chạy trước mọi dòng code,
// nên phải đặt process.env trước rồi mới import động (await import) các module của app (AN-6).
process.env.NODE_ENV = "test";
process.env.ML_API_URL = "http://127.0.0.1:8000";
process.env.ML_TIMEOUT_MS = "100";

const { createApp } = await import("../../src/app.js");
const { openDatabase } = await import("../../src/config/db.js");
const { migrate, MIGRATIONS } = await import("../../src/db/schema.js");
const { seedIfEmpty } = await import("../../src/db/seed.js");
const { importPlaces } = await import("../../src/db/importPlaces.js");

// Test chỉ import từ file này, để thứ tự "đặt env rồi mới import" luôn đúng.
export { openDatabase, migrate, MIGRATIONS, seedIfEmpty, importPlaces };

export const ML_URL = "http://127.0.0.1:8000";

// Toạ độ giả: dịch về phía bắc trên cùng kinh tuyến, nên khoảng cách = 6371 km × Δvĩ độ (radian).
export const BASE = { lat: 10.77, lng: 106.7 };
export const northOf = (km) => BASE.lat + ((km / 6371) * 180) / Math.PI;

/** Một bản ghi giống file do `python -m recommender.export_places` ghi ra (FR-18). */
export function exportRecord(key, { km = 0, venue = "restaurant", rating = 4.5, reviewCount = 100, name, city = "Ho Chi Minh City" } = {}) {
  return {
    place_key: key,
    name: name ?? `Quán Giả ${key}`,
    venue,
    category: venue === "restaurant" ? "Nhà hàng" : "Quán cà phê",
    tags: venue === "restaurant" ? ["vietnamese"] : [],
    lat: northOf(km),
    lng: BASE.lng,
    rating: rating,
    review_count: rating === null ? 0 : reviewCount,
    address: `${key} Đường Giả, Hạnh Thông, Hồ Chí Minh, Việt Nam`,
    area: "Hạnh Thông",
    city,
    opening_hours: rating === null ? null : "Hằng ngày 07:00–22:00",
  };
}

/** Một bản ghi ML item (FR-7) cho place_key, để fake ML API trả về. */
export const mlItem = (record, distanceKm) => ({
  place_key: record.place_key, name: record.name, venue: record.venue, category: record.category,
  tags: record.tags, lat: record.lat, lng: record.lng, distance_km: distanceKm,
  rating: record.rating, review_count: record.review_count, address: record.address,
});

/**
 * Fake fetch cho ML API. `handler(url, init)` trả về Response (hoặc Promise).
 * Mỗi lần gọi được ghi vào `calls` với body đã parse.
 */
export function fakeMl(handler) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET", body: init.body ? JSON.parse(init.body) : undefined });
    return handler(String(url), init);
  };
  return { fetchImpl, calls };
}

export const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** Fake ML chỉ trả lời khi bị huỷ bởi signal (timeout thật của client, AN-6). */
export const neverAnswers = (_url, init) =>
  new Promise((_resolve, reject) => {
    if (!init?.signal) return; // không có signal → treo; test sẽ hết giờ và fail
    init.signal.addEventListener("abort", () => reject(init.signal.reason));
  });

/** Mở DB trong RAM, migrate, (tuỳ chọn) seed mẫu, chạy app ở cổng ngẫu nhiên. */
export async function startMlApp({ fetchImpl, seed = true } = {}) {
  const db = openDatabase(":memory:");
  migrate(db);
  if (seed) seedIfEmpty(db);
  const app = createApp({ db, fetchImpl });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const url = `http://127.0.0.1:${server.address().port}`;
  const api = async (method, path) => {
    const res = await fetch(url + path, { method });
    return { status: res.status, body: await res.json() };
  };
  const close = () => new Promise((resolve) => server.close(() => { db.close(); resolve(); }));
  return { url, db, api, close };
}
