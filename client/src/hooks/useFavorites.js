import { useCallback, useEffect, useState } from 'react';
import {
  fetchFavorites,
  addFavoritePlace,
  removeFavoritePlace
} from '../services/favoritesService';

export default function useFavorites(user) {
  const [favoritePlaces, setFavoritePlaces] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshFavorites = useCallback(async () => {
    if (!user) {
      setFavoritePlaces([]);
      setFavorites([]);
      return [];
    }

    setLoading(true);
    try {
      const { items } = await fetchFavorites(100);
      setFavoritePlaces(items);
      setFavorites(items.map((place) => place.id));
      return items;
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshFavorites().catch(() => {});
  }, [refreshFavorites]);

  const toggleFavorite = useCallback(async (placeId, placeData = null) => {
    const exists = favorites.includes(placeId);

    setFavorites((current) =>
      exists ? current.filter((id) => id !== placeId) : [placeId, ...current]
    );
    if (exists) {
      setFavoritePlaces((current) => current.filter((p) => p.id !== placeId));
    } else if (placeData) {
      setFavoritePlaces((current) =>
        current.some((p) => p.id === placeId) ? current : [placeData, ...current]
      );
    }

    try {
      if (exists) {
        await removeFavoritePlace(placeId);
      } else {
        await addFavoritePlace(placeId);
        if (!placeData) {
          await refreshFavorites();
        }
      }
    } catch (error) {
      await refreshFavorites().catch(() => {});
      throw error;
    }
  }, [favorites, refreshFavorites]);

  const isFavorite = useCallback(
    (placeId) => favorites.includes(placeId),
    [favorites]
  );

  return {
    favorites,
    favoritePlaces,
    loading,
    refreshFavorites,
    toggleFavorite,
    isFavorite
  };
}
