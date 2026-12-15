<<<<<<< HEAD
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
=======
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
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

  const isFavorite = useCallback(
    (placeId) => favorites.includes(placeId),
    [favorites]
  );

  return {
    favorites,
<<<<<<< HEAD
    favoritePlaces,
    loading,
    refreshFavorites,
=======
    setFavorites: updateFavorites,
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
    toggleFavorite,
    isFavorite
  };
}
