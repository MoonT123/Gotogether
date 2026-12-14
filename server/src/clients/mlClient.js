// Client gọi ML API (spec 004, plan D-B4). Hợp đồng: ml/contract/openapi-v1.json.
//
// Mỗi lần gọi có timeout (AbortSignal.timeout, mặc định 2 s, FR-16). Lỗi được chia hai loại để
// service quyết định: ML hỏng → MlUnavailable (dùng fallback); người gọi gửi sai → MlBadRequest (400).
// Tài liệu: https://nodejs.org/api/globals.html#static-method-abortsignaltimeoutdelay

/** ML trả 4xx: dữ liệu gửi đi sai. `status` giữ mã gốc (vd 404 khi place_key không có trong model). */
export class MlBadRequest extends Error {
  constructor(message, status) {
    super(message);
    this.name = "MlBadRequest";
    this.status = status;
  }
}

/** ML không trả lời được: hết giờ, lỗi mạng, 5xx hoặc trả về thứ không phải JSON. */
export class MlUnavailable extends Error {
  constructor(message) {
    super(message);
    this.name = "MlUnavailable";
  }
}

// FastAPI trả {"detail": "..."} hoặc {"detail": [{"loc", "msg", "type"}, ...]} (lỗi 422).
function detailMessage(body, status) {
  const detail = body?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length) return detail.map((d) => d?.msg ?? String(d)).join("; ");
  return `ML API answered ${status}`;
}

export function createMlClient({ baseUrl, timeoutMs, fetchImpl = globalThis.fetch }) {
  const root = baseUrl.replace(/\/+$/, ""); // bỏ dấu "/" cuối để không thành "//v1"

  async function call(path, init) {
    let response;
    let body;
    try {
      // signal huỷ request sau timeoutMs; nó cũng huỷ việc đọc body bên dưới.
      response = await fetchImpl(root + path, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      body = await response.json().catch(() => null);
    } catch (error) {
      const reason = error?.name === "TimeoutError" ? `timed out after ${timeoutMs} ms` : error?.message;
      throw new MlUnavailable(`ML API unavailable: ${reason}`);
    }
    if (response.status >= 500) throw new MlUnavailable(`ML API answered ${response.status}`);
    if (response.status >= 400) throw new MlBadRequest(detailMessage(body, response.status), response.status);
    if (!response.ok || body === null) throw new MlUnavailable(`ML API answered ${response.status} without JSON`);
    return body;
  }

  return {
    recommend: (body) =>
      call("/v1/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    similar(placeKey, query = {}) {
      // Bỏ giá trị undefined, nếu không URLSearchParams sẽ gửi chữ "undefined".
      const params = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined));
      const qs = params.size ? `?${params}` : "";
      return call(`/v1/places/${encodeURIComponent(placeKey)}/similar${qs}`, { method: "GET" });
    },
  };
}
