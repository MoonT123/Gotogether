import { useState, useCallback } from 'react';

import {
  getFavorites,
  setFavorites
} from '../services/favoritesService.js';

export default function useFavorites() {
  const [favorites, setFavoritesState] = useState(() => getFavorites());

  const updateFavorites = useCallback((updatedFavorites) => {
    setFavorites(updatedFavorites);
    setFavoritesState(updatedFavorites);
  }, []);

  const toggleFavorite = useCallback((placeId) => {
    setFavoritesState((current) => {
      const exists = current.includes(placeId);

      const updated = exists
        ? current.filter((id) => id !== placeId)
        : [...current, placeId];

      setFavorites(updated);
      return updated;
    });
  }, []);

  const isFavorite = useCallback(
    (placeId) => favorites.includes(placeId),
    [favorites]
  );

  return {
    favorites,
    setFavorites: updateFavorites,
    toggleFavorite,
    isFavorite
  };
}
