// Gợi ý quán: gọi ML API, đổi place_key thành quán trong DB, và fallback khi ML hỏng
// (spec 004 FR-14..FR-16, plan D-B4..D-B6).
//
// "Graceful degradation": ML sập thì app vẫn có danh sách hợp lý (quán tốt gần đó), chỉ mất phần
// cá nhân hoá. meta.source cho client biết danh sách đến từ đâu: "ml" hay "fallback".
import { MlBadRequest, MlUnavailable } from "../clients/mlClient.js";
import { VENUE_CATEGORY } from "../db/importPlaces.js";
import { badRequest, notFound } from "../utils/errors.js";
import { logger } from "../utils/logger.js";

// Chuẩn hoá venue giống ML (C21): " Café " → "café".
const normaliseVenue = (venue) => venue.normalize("NFC").trim().toLowerCase();

export function createRecommendationsService({ repo, ml }) {
  // Gắn khoảng cách ML tính vào từng quán, theo thứ tự ML trả về.
  function mapItems(items, viewerId) {
    const distance = new Map(items.map((i) => [i.place_key, i.distance_km]));
    const { places, missing } = repo.byKeys(items.map((i) => i.place_key), viewerId);
    return {
      places: places.map((p) => ({ ...p, distanceKm: distance.get(p.placeKey) })),
      missing, // > 0: DB và phiên bản model lệch nhau (R-2), cần import lại
    };
  }

  return {
    async recommend({ lat, lng, radius_km, k, preferences, venue }, viewerId = null) {
      try {
        const result = await ml.recommend({ lat, lng, radius_km, k, preferences, venue });
        const { places, missing } = mapItems(result.items, viewerId);
        return {
          items: places,
          meta: { source: "ml", modelVersion: result.model_version, strategy: result.strategy, missing },
        };
      } catch (error) {
        // Dữ liệu sai (vd preference lạ): báo cho người dùng, KHÔNG che bằng fallback (FR-16, AC-25).
        if (error instanceof MlBadRequest) throw badRequest(error.message, { code: "ML_BAD_REQUEST" });
        if (!(error instanceof MlUnavailable)) throw error;
        logger.warn(`[recommendations] ${error.message}; serving fallback`);
        const category = venue ? (VENUE_CATEGORY[normaliseVenue(venue)] ?? "__unknown__") : null;
        const items = repo.nearby({ lat, lng, radiusKm: radius_km, k, category }, viewerId);
        return { items, meta: { source: "fallback" } };
      }
    },

    async similar(id, { k, radius_km }, viewerId = null) {
      const row = repo.keyOf(id);
      if (!row) throw notFound("Place not found.");
      // Quán mẫu không có place_key: model không biết nó, nên không có quán tương tự (FR-15).
      if (!row.place_key) return { items: [], meta: { source: "none" } };
      try {
        const result = await ml.similar(row.place_key, { k, radius_km });
        const { places, missing } = mapItems(result.items, viewerId);
        return {
          items: places.filter((p) => p.id !== id),
          meta: { source: "ml", modelVersion: result.model_version, strategy: result.strategy, missing },
        };
      } catch (error) {
        // 404 từ ML: quán có trong DB nhưng không có trong phiên bản model (R-2) → danh sách rỗng.
        if (error instanceof MlBadRequest && error.status === 404) {
          return { items: [], meta: { source: "ml", missing: 1 } };
        }
        if (error instanceof MlBadRequest) throw badRequest(error.message, { code: "ML_BAD_REQUEST" });
        if (!(error instanceof MlUnavailable)) throw error;
        logger.warn(`[recommendations] ${error.message}; similar falls back to an empty list`);
        return { items: [], meta: { source: "fallback" } };
      }
    },
  };
}
