import { ok, created } from "../utils/response.js";

export function createReviewsController({ reviews }) {
  return {
    list(req, res) {
      const { items, meta } = reviews.list(req.valid.params.id, req.valid.query);
      ok(res, items, meta);
    },
    create: (req, res) => created(res, reviews.create(req.valid.params.id, req.user, req.valid.body)),
    update: (req, res) => ok(res, reviews.update(req.valid.params.id, req.user, req.valid.body)),
    remove: (req, res) => ok(res, reviews.remove(req.valid.params.id, req.user)),
  };
}
