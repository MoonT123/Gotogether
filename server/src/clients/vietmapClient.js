// Client gọi Vietmap Route v4. Tài liệu: https://maps.vietmap.vn/docs/map-api/route-version/route-v4/
//
// Giống mlClient: mỗi lần gọi có timeout, và lỗi được đổi thành kiểu lỗi riêng để service quyết định.
// Thông báo lỗi ở đây KHÔNG BAO GIỜ chứa URL hay error.message, vì URL có key và vị trí người dùng.

const ROUTE_URL = "https://maps.vietmap.vn/api/route/v4";

/** Vietmap không trả lời được: thiếu key, hết giờ, lỗi mạng, hết quota, dữ liệu lạ. */
export class VietmapUnavailable extends Error {
  constructor(reason) {
    super(`Vietmap unavailable: ${reason}`);
    this.name = "VietmapUnavailable";
  }
}

/** Vietmap trả lời bình thường nhưng không có đường đi giữa hai điểm. */
export class NoRouteFound extends Error {
  constructor() {
    super("Vietmap found no route");
    this.name = "NoRouteFound";
  }
}

const isUsable = (path) =>
  Number.isFinite(path?.distance) && Number.isFinite(path?.time) &&
  path.points?.type === "LineString" && Array.isArray(path.points.coordinates) && path.points.coordinates.length > 0;

export function createVietmapClient({ servicesKey, timeoutMs, fetchImpl = globalThis.fetch }) {
  return {
    /** from, to: { lat, lng }. Trả về path đầu tiên của Vietmap (mét, mili giây, GeoJSON). */
    async route(from, to) {
      if (!servicesKey) throw new VietmapUnavailable("VIETMAP_SERVICES_KEY is not set");

      const params = new URLSearchParams({ apikey: servicesKey, vehicle: "motorcycle", points_encoded: "false" });
      // Thứ tự điểm quyết định chiều đi: người dùng trước, quán sau. Vietmap nhận "lat,lng".
      for (const p of [from, to]) params.append("point", `${p.lat},${p.lng}`);

      let response;
      let body;
      try {
        response = await fetchImpl(`${ROUTE_URL}?${params}`, { signal: AbortSignal.timeout(timeoutMs) });
        // Lỗi 401 có body rỗng, 423 là chữ thường: chỉ đọc JSON khi HTTP thành công.
        if (response.ok) body = await response.json();
      } catch (error) {
        throw new VietmapUnavailable(error?.name ?? "unknown error");
      }
      if (!response.ok) throw new VietmapUnavailable(`HTTP ${response.status}`);
      // Vietmap báo một số lỗi bằng HTTP 200 kèm `code` khác "OK".
      if (body?.code === "ZERO_RESULTS") throw new NoRouteFound();
      if (body?.code !== "OK") throw new VietmapUnavailable("the answer code is not OK");
      const path = body.paths?.[0];
      if (!isUsable(path)) throw new VietmapUnavailable("unexpected answer format");
      return path;
    },
  };
}
