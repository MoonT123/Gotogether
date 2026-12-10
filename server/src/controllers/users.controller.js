import { ok } from "../utils/response.js";

export function createUsersController({ users }) {
  return {
    me: (req, res) => ok(res, users.getProfile(req.user)),
    async update(req, res) {
      ok(res, await users.updateProfile(req.user, req.valid.body));
    },
    async changePassword(req, res) {
      ok(res, await users.changePassword(req.user, req.valid.body));
    },
    avatar(req, res) {
      const { mime, buffer } = users.getAvatar(req.valid.params.id);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.type(mime).send(buffer);
    },
  };
}
