import { ok, created } from "../utils/response.js";

export function createPlacesController({ places }) {
  const viewer = (req) => req.user?.id ?? null;
  return {
    list(req, res) {
      const { items, meta } = places.list(req.valid.query, viewer(req));
      ok(res, items, meta);
    },
    featured: (req, res) => ok(res, places.featured(req.valid.query.limit, viewer(req))),
    loved: (req, res) => ok(res, places.loved(req.valid.query.limit, viewer(req))),
    get: (req, res) => ok(res, places.get(req.valid.params.id, viewer(req))),
    categories: (_req, res) => ok(res, places.categories()),
    cities: (_req, res) => ok(res, places.cities()),
    create: (req, res) => created(res, places.create(req.valid.body)),
    update: (req, res) => ok(res, places.update(req.valid.params.id, req.valid.body)),
    remove(req, res) {
      places.remove(req.valid.params.id);
      res.status(204).end();
    },
  };
}
