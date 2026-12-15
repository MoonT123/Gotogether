import { ok } from "../utils/response.js";

export function createDirectionsController({ directions }) {
  return {
    async route(req, res) {
      ok(res, await directions.routeTo(req.valid.params.id, req.valid.query.from));
    },
  };
}
