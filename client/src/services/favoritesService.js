import {
<<<<<<< HEAD
  getFavorites as fetchFavoritesApi,
  addFavorite as addFavoriteApi,
  removeFavorite as removeFavoriteApi
} from './api';
import { toDisplayPlace } from './placesService';

export async function fetchFavorites(limit = 100) {
  const response = await fetchFavoritesApi({ limit });
  return {
    items: (response.data || []).map(toDisplayPlace),
    total: response.meta?.total ?? (response.data || []).length
  };
}

export async function addFavoritePlace(placeId) {
  const response = await addFavoriteApi(placeId);
  return response.data;
}

export async function removeFavoritePlace(placeId) {
  const response = await removeFavoriteApi(placeId);
  return response.data;
=======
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
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
}
