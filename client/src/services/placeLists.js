import { getLovedPlaces, getSimilarPlaces } from './api.js';
import { toUiPlace } from './placeAdapter.js';

/** Quán được người dùng GoTogether đánh giá tốt. */
export async function fetchLoved(limit = 4) {
  const { data } = await getLovedPlaces(limit);
  return data.map((p) => ({
    ...toUiPlace(p),
    note: `♥ ${p.appRating.toFixed(1)} from ${p.appReviewCount} GoTogether reviews`
  }));
}

/** Quán tương tự do model gợi ý. Đây là phần phụ của trang: có lỗi thì trả danh sách rỗng để ẩn đi. */
export async function fetchSimilar(placeId) {
  try {
    const { data } = await getSimilarPlaces(placeId, { k: 4, radius_km: 10 });
    return data.map(toUiPlace);
  } catch {
    return [];
  }
}
