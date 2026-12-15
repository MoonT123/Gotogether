import { ok, created } from "../utils/response.js";

export function createAuthController({ auth, users }) {
  return {
    async register(req, res) {
      created(res, await auth.register(req.valid.body));
    },
    async login(req, res) {
      ok(res, await auth.login(req.valid.body));
    },
    async google(req, res) {
      ok(res, await auth.loginWithGoogle(req.valid.body));
    },
    async forgotPassword(req, res) {
      const { devResetToken } = await auth.requestPasswordReset(req.valid.body);
      ok(res, {
        message: "If an account exists for that email, a password reset link has been prepared.",
        ...(devResetToken && { devResetToken }),
      });
    },
    async resetPassword(req, res) {
      ok(res, await auth.resetPassword(req.valid.body));
    },
    async logout(req, res) {
      ok(res, await auth.logout(req.user));
    },
    me(req, res) {
      ok(res, users.getProfile(req.user));
    },
  };
}
