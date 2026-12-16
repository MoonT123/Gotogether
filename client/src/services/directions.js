// Hàm thuần cho bản đồ và chỉ đường: không phụ thuộc React hay SDK, nên test được bằng node --test.

export const hasPosition = (place) => place?.lat != null && place?.lng != null;

export const routeSummary = ({ distanceKm, durationMin }) => `${distanceKm} km · ${durationMin} phút đi xe máy`;

export function stepDistance(metres) {
  if (!metres) return '';
  return metres < 1000 ? `${metres} m` : `${(Math.round(metres / 100) / 10).toFixed(1)} km`;
}

/** Hai góc [tây nam, đông bắc] bao trọn tuyến đường, dạng [lng, lat] như SDK cần. */
export function lineBounds(line) {
  const lngs = line.coordinates.map((c) => c[0]);
  const lats = line.coordinates.map((c) => c[1]);
  const min = (values) => values.reduce((a, b) => Math.min(a, b));
  const max = (values) => values.reduce((a, b) => Math.max(a, b));
  return [[min(lngs), min(lats)], [max(lngs), max(lats)]];
}

// Mã lỗi chuẩn của trình duyệt: https://developer.mozilla.org/docs/Web/API/GeolocationPositionError/code
const POSITION_ERRORS = {
  1: 'Vui lòng cho phép truy cập vị trí để xem chỉ đường.',
  2: 'Không tìm thấy vị trí của bạn. Vui lòng thử lại.',
  3: 'Tìm vị trí mất quá nhiều thời gian. Vui lòng thử lại.'
};

/** Đổi Geolocation API (dạng callback) thành Promise. Trình duyệt chỉ cho phép trên https hoặc localhost. */
export function askPosition(geolocation = globalThis.navigator?.geolocation) {
  return new Promise((resolve, reject) => {
    if (!geolocation) {
      reject(new Error('Trình duyệt của bạn không hỗ trợ định vị.'));
      return;
    }
    geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      ({ code }) => reject(new Error(POSITION_ERRORS[code] ?? POSITION_ERRORS[2])),
      { timeout: 10_000, maximumAge: 60_000, enableHighAccuracy: true }
    );
  });
}
