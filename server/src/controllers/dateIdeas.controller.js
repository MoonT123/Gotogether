import { ok } from "../utils/response.js";

export function createDateIdeasController({ dateIdeas }) {
  return {
    list: (_req, res) => ok(res, dateIdeas.list()),
    get: (req, res) => ok(res, dateIdeas.get(req.valid.params.id)),
    save: (req, res) => ok(res, dateIdeas.save(req.valid.params.id, req.user.id)),
  };
}
