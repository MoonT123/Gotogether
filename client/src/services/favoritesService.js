import {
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
}
