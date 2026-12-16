import { getLovedPlaces, getSimilarPlaces } from './api.js';
import { toUiPlace } from './placeAdapter.js';

/** Quán được người dùng GoTogether đánh giá tốt. */
export async function fetchLoved(limit = 4) {
  const { data } = await getLovedPlaces(limit);
  return data.map((p) => ({
    ...toUiPlace(p),
    note: `♥ ${p.appRating.toFixed(1)} từ ${p.appReviewCount} đánh giá trên GoTogether`
  }));
}

/** Quán tương tự do model gợi ý. Đây là phần phụ của trang: có lỗi thì trả danh sách rỗng để ẩn đi. */
export async function fetchSimilar(placeId) {
  try {
    const { data } = await getSimilarPlaces(placeId, { k: 4, radius_km: 10 });
    // Khoảng cách ở đây tính từ quán đang xem, không phải từ người dùng.
    return data.map((p) => ({ ...toUiPlace(p), distanceLabel: 'Cách địa điểm này' }));
  } catch {
    return [];
  }
}
