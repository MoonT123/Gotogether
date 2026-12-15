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
    googleConfig(_req, res) {
      ok(res, auth.googleConfig());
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
    // Tokens are stateless, so signing out means the client discards its token.
    logout(_req, res) {
      ok(res, { message: "Logged out." });
    },
    me(req, res) {
      ok(res, users.getProfile(req.user));
    },
  };
}
