// Hàm thuần cho bản đồ và chỉ đường: không phụ thuộc React hay SDK, nên test được bằng node --test.

export const hasPosition = (place) => place?.lat != null && place?.lng != null;

export const routeSummary = ({ distanceKm, durationMin }) => `${distanceKm} km · ${durationMin} min by motorbike`;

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
  1: 'Please allow location access in your browser to get directions.',
  2: 'We could not find your location. Please try again.',
  3: 'Finding your location took too long. Please try again.'
};

/** Đổi Geolocation API (dạng callback) thành Promise. Trình duyệt chỉ cho phép trên https hoặc localhost. */
export function askPosition(geolocation = globalThis.navigator?.geolocation) {
  return new Promise((resolve, reject) => {
    if (!geolocation) {
      reject(new Error('Your browser does not support location.'));
      return;
    }
    geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      ({ code }) => reject(new Error(POSITION_ERRORS[code] ?? POSITION_ERRORS[2])),
      { timeout: 10_000, maximumAge: 60_000, enableHighAccuracy: true }
    );
  });
}
