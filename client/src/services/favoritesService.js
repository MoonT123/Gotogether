import { addFavorite, getFavorites, removeFavorite } from './api.js';
import { toUiPlace } from './placeAdapter.js';

// Favorite nằm trong tài khoản (database), nên đăng nhập ở máy khác vẫn thấy.
export async function fetchFavorites(limit = 100) {
  const { data } = await getFavorites({ limit });
  return data.map(toUiPlace);
}

export const addFavoritePlace = (placeId) => addFavorite(placeId);

export const removeFavoritePlace = (placeId) => removeFavorite(placeId);
