import {
  readStorage,
  writeStorage
} from './storageService.js';

const FAVORITES_KEY = 'favorites';

// Lấy danh sách yêu thích
export function getFavorites() {
  return readStorage(FAVORITES_KEY, []);
}

// Lưu danh sách yêu thích
export function setFavorites(favorites) {
  writeStorage(FAVORITES_KEY, favorites);
}

// Thêm hoặc xóa địa điểm khỏi danh sách yêu thích
export function toggleFavorite(placeId) {
  const favorites = getFavorites();

  const exists = favorites.includes(placeId);

  const updatedFavorites = exists
    ? favorites.filter((id) => id !== placeId)
    : [...favorites, placeId];

  setFavorites(updatedFavorites);

  return updatedFavorites;
}

// Kiểm tra địa điểm có nằm trong danh sách yêu thích không
export function isFavorite(placeId) {
  return getFavorites().includes(placeId);
}