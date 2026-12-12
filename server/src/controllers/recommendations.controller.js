// Nhận request đã được validate, gọi service, trả {success, data, meta} như mọi route của app.
import { ok } from "../utils/response.js";

export function createRecommendationsController({ recommendations }) {
  const viewer = (req) => req.user?.id ?? null;
  return {
    async recommend(req, res) {
      const { items, meta } = await recommendations.recommend(req.valid.query, viewer(req));
      ok(res, items, meta);
    },
    async similar(req, res) {
      const { items, meta } = await recommendations.similar(req.valid.params.id, req.valid.query, viewer(req));
      ok(res, items, meta);
    },
  };
}
