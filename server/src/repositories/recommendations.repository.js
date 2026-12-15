// Truy vấn dùng cho gợi ý (spec 004, plan D-B5, D-B6). Trả về đúng dạng quán của app (toPlace).
import { toPlace } from "./places.repository.js";

const KM_PER_DEGREE = 111.32; // 1 độ vĩ ≈ 111,32 km

// Cùng cột yêu thích như repository của nhóm: mỗi quán biết người xem đã thích chưa.
const SELECT =
  "SELECT p.*, (? IS NOT NULL AND EXISTS (SELECT 1 FROM favorites f WHERE f.user_id = ? AND f.place_id = p.id)) AS is_favorite FROM places_view p";

/** Khoảng cách đường tròn lớn (haversine), km. Cùng công thức với ml/recommender/rank.py. */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const rad = (d) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export function createRecommendationsRepository(db) {
  const keyOf = db.prepare("SELECT id, place_key FROM places WHERE id = ?");

  return {
    /** { id, place_key } của một quán, hoặc undefined. */
    keyOf: (id) => keyOf.get(id),

    /** Các quán có place_key trong `keys`, theo ĐÚNG thứ tự của `keys`; key không có trong DB bị bỏ và đếm. */
    byKeys(keys, viewerId = null) {
      if (!keys.length) return { places: [], missing: 0 };
      const rows = db
        .prepare(`${SELECT} WHERE p.place_key IN (${keys.map(() => "?").join(",")})`)
        .all(viewerId, viewerId, ...keys);
      const byKey = new Map(rows.map((r) => [r.place_key, toPlace(r)]));
      const places = keys.filter((k) => byKey.has(k)).map((k) => byKey.get(k));
      return { places, missing: keys.length - places.length };
    },

    /**
     * Fallback khi ML không trả lời (FR-16, C17, C22): quán catalogue trong bán kính, xếp theo
     * rating giảm, số review giảm, khoảng cách tăng, rồi id tăng (để thứ tự luôn ổn định).
     * Bước 1, SQL: lọc thô bằng hình chữ nhật bao quanh vòng tròn (dùng được index lat/lng).
     * Bước 2, JS: khoảng cách chính xác. Không dùng hàm toán trong SQL vì chưa kiểm chứng
     * với SQLite đi kèm Node 22 (plan E-6, D-B5).
     */
    nearby({ lat, lng, radiusKm, k, category = null }, viewerId = null) {
      const dLat = radiusKm / KM_PER_DEGREE;
      const dLng = radiusKm / (KM_PER_DEGREE * Math.max(Math.cos((lat * Math.PI) / 180), 0.01));
      const where = ["p.place_key IS NOT NULL", "p.lat BETWEEN ? AND ?", "p.lng BETWEEN ? AND ?"];
      const params = [lat - dLat, lat + dLat, lng - dLng, lng + dLng];
      if (category) {
        where.push("p.category = ?");
        params.push(category);
      }
      const rows = db.prepare(`${SELECT} WHERE ${where.join(" AND ")}`).all(viewerId, viewerId, ...params);
      return rows
        .map((r) => ({ place: toPlace(r), distanceKm: haversineKm(lat, lng, r.lat, r.lng) }))
        .filter((x) => x.distanceKm <= radiusKm)
        .sort(
          (a, b) =>
            b.place.rating - a.place.rating ||
            b.place.reviewCount - a.place.reviewCount ||
            a.distanceKm - b.distanceKm ||
            a.place.id - b.place.id
        )
        .slice(0, k)
        .map(({ place, distanceKm }) => ({ ...place, distanceKm: Math.round(distanceKm * 1000) / 1000 }));
    },
  };
}
