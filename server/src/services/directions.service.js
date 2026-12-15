// Chỉ đường xe máy từ vị trí người dùng tới một quán. Không lưu vị trí, không lưu kết quả.
import { AppError, notFound } from "../utils/errors.js";
import { logger } from "../utils/logger.js";
import { NoRouteFound, VietmapUnavailable } from "../clients/vietmapClient.js";

export function createDirectionsService({ places, vietmap }) {
  return {
    async routeTo(placeId, from) {
      const place = places.findById(placeId);
      if (!place) throw notFound("Place not found");
      // Quán mẫu không có toạ độ. So với null vì 0 vẫn là toạ độ hợp lệ.
      if (place.lat === null || place.lng === null) {
        throw new AppError(422, "This place has no exact position", { code: "NO_POSITION" });
      }

      let path;
      try {
        path = await vietmap.route(from, { lat: place.lat, lng: place.lng });
      } catch (error) {
        if (error instanceof NoRouteFound) {
          throw new AppError(422, "No motorbike route was found to this place.", { code: "NO_ROUTE" });
        }
        if (!(error instanceof VietmapUnavailable)) throw error;
        logger.warn(`[directions] ${error.message}`);
        throw new AppError(503, "Directions are unavailable right now", { code: "DIRECTIONS_UNAVAILABLE" });
      }

      return {
        distanceKm: Math.round(path.distance / 100) / 10, // mét → km, làm tròn 0.1
        durationMin: Math.max(1, Math.ceil(path.time / 60_000)), // mili giây → phút, làm tròn lên
        line: { type: "LineString", coordinates: path.points.coordinates },
        steps: (path.instructions ?? []).map((s) => ({ text: s.text, distanceM: Math.round(s.distance) })),
      };
    },
  };
}
