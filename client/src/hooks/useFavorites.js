import { useCallback, useEffect, useRef, useState } from 'react';

import {
  addFavoritePlace,
  fetchFavorites,
  removeFavoritePlace
} from '../services/favoritesService.js';

/** Favorite của tài khoản đang đăng nhập. Khách (user = null) luôn có danh sách rỗng. */
export default function useFavorites(user) {
  const userId = user?.role === 'user' ? user.id : null;

  const [favoritePlaces, setFavoritePlaces] = useState([]);
  const [loading, setLoading] = useState(false);

  // Người dùng có thể đăng xuất khi request chưa xong; kết quả của tài khoản cũ phải bị bỏ.
  const currentUserId = useRef(userId);
  currentUserId.current = userId;

  const refreshFavorites = useCallback(async () => {
    if (userId === null) {
      setFavoritePlaces([]);
      return;
    }
    setLoading(true);
    try {
      const places = await fetchFavorites();
      if (currentUserId.current === userId) setFavoritePlaces(places);
    } finally {
      if (currentUserId.current === userId) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setFavoritePlaces([]);
    setLoading(false);
    refreshFavorites().catch(() => {});
  }, [refreshFavorites]);

  const isFavorite = useCallback(
    (placeId) => favoritePlaces.some((place) => place.id === placeId),
    [favoritePlaces]
  );

  // Đổi trên màn hình trước cho nhanh; nếu server từ chối thì tải lại danh sách đúng.
  const toggleFavorite = useCallback(async (place) => {
    const exists = isFavorite(place.id);
    setFavoritePlaces((current) =>
      exists
        ? current.filter((item) => item.id !== place.id)
        : [place, ...current.filter((item) => item.id !== place.id)]
    );
    try {
      await (exists ? removeFavoritePlace(place.id) : addFavoritePlace(place.id));
    } catch (error) {
      await refreshFavorites().catch(() => {});
      throw error;
    }
  }, [isFavorite, refreshFavorites]);

  return {
    favorites: favoritePlaces.map((place) => place.id),
    favoritePlaces,
    loading,
    refreshFavorites,
    toggleFavorite,
    isFavorite
  };
}
