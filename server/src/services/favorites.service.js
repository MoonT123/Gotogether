import { notFound } from "../utils/errors.js";

export function createFavoritesService({ repos }) {
  const { favorites, places } = repos;

  return {
    list(userId, { limit } = {}) {
      const items = favorites
        .placeIds(userId, limit)
        .map((id) => places.findById(id, userId))
        .filter(Boolean);
      return { items, count: favorites.count(userId) };
    },

    add(userId, placeId) {
      if (!places.findById(placeId)) throw notFound("Place not found");
      const added = favorites.add(userId, placeId);
      return { placeId, isFavorite: true, added, count: favorites.count(userId) };
    },

    remove(userId, placeId) {
      const removed = favorites.remove(userId, placeId);
      return { placeId, isFavorite: false, removed, count: favorites.count(userId) };
    },
  };
}
