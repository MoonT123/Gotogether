import { ok } from "../utils/response.js";

export function createFavoritesController({ favorites }) {
  return {
    list(req, res) {
      const { items, count } = favorites.list(req.user.id, req.valid.query);
      ok(res, items, { total: count });
    },
    add: (req, res) => ok(res, favorites.add(req.user.id, req.valid.params.placeId)),
    remove: (req, res) => ok(res, favorites.remove(req.user.id, req.valid.params.placeId)),
  };
}
