import {
  readStorage,
  writeStorage
} from './storageService.js';

const FAVORITES_KEY = 'favorites_v2';

export function getFavorites() {
  return readStorage(FAVORITES_KEY, []);
}

export function setFavorites(favorites) {
  writeStorage(FAVORITES_KEY, favorites);
}

export function toggleFavorite(placeId) {
  const favorites = getFavorites();

  const exists = favorites.includes(placeId);

  const updatedFavorites = exists
    ? favorites.filter((id) => id !== placeId)
    : [...favorites, placeId];

  setFavorites(updatedFavorites);

  return updatedFavorites;
}

export function isFavorite(placeId) {
  return getFavorites().includes(placeId);
}
