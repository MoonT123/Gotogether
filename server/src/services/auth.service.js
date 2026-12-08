import { createHash, randomBytes } from "node:crypto";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { signToken } from "../utils/token.js";
import { AppError, conflict, unauthorized, badRequest } from "../utils/errors.js";
import { isUniqueViolation, withTransaction } from "../config/db.js";
import { logger } from "../utils/logger.js";

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const GOOGLE_TOKENINFO = "https://oauth2.googleapis.com/tokeninfo?id_token=";

/** Public representation of a user (never contains the password hash). */
export function toPublicUser(user, { favoritesCount } = {}) {
  const out = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    dateOfBirth: user.dateOfBirth,
    gender: user.gender,
    hasPassword: Boolean(user.passwordHash),
    createdAt: user.createdAt,
  };
  if (favoritesCount !== undefined) out.favoritesCount = favoritesCount;
  return out;
}

export function createAuthService({ db, repos, config, fetchImpl = globalThis.fetch }) {
  const { users, passwordResets } = repos;

  // Used to spend the same time on unknown emails as on wrong passwords.
  const dummyHash = hashPassword("not-a-real-password");

  const issueToken = (user) =>
    signToken({ sub: String(user.id), tv: user.tokenVersion }, config.jwtSecret, config.jwtExpiresDays * 86400);

  const session = (user) => ({
    token: issueToken(user),
    user: toPublicUser(user, { favoritesCount: users.countFavorites(user.id) }),
  });

  return {
    issueToken,
    session,

    async register({ name, email, password, dateOfBirth, gender }) {
      if (users.findByEmail(email)) throw conflict("An account with this email already exists.");
      const passwordHash = await hashPassword(password);
      try {
        const user = users.create({ name, email, passwordHash, dateOfBirth: dateOfBirth ?? null, gender: gender ?? null });
        return session(user);
      } catch (error) {
        if (isUniqueViolation(error)) throw conflict("An account with this email already exists.");
        throw error;
      }
    },

    async login({ email, password }) {
      const user = users.findByEmail(email);
      const valid = user?.passwordHash
        ? await verifyPassword(password, user.passwordHash)
        : (await verifyPassword(password, await dummyHash), false);
      if (!user || !valid) throw unauthorized("Incorrect email or password.");
      return session(user);
    },

    /** "Continue with Google": verifies a Google ID token and signs the person in (creating the account if needed). */
    async loginWithGoogle({ idToken }) {
      if (!config.googleClientId) {
        throw new AppError(501, "Google sign-in is not configured on this server.");
      }
      let info;
      try {
        const response = await fetchImpl(GOOGLE_TOKENINFO + encodeURIComponent(idToken));
        if (!response.ok) throw new Error(`tokeninfo ${response.status}`);
        info = await response.json();
      } catch (error) {
        logger.warn("[auth] Google token verification failed:", error.message);
        throw unauthorized("Google sign-in failed. Please try again.");
      }
      const valid =
        info.aud === config.googleClientId &&
        ["accounts.google.com", "https://accounts.google.com"].includes(info.iss) &&
        String(info.email_verified) === "true" &&
        info.sub && info.email;
      if (!valid) throw unauthorized("Google sign-in failed. Please try again.");

      const email = String(info.email).toLowerCase();
      let user = users.findByGoogleSub(info.sub);
      if (!user) {
        const sameEmail = users.findByEmail(email);
        if (sameEmail) {
          users.linkGoogle(sameEmail.id, info.sub); // email is verified by Google
          user = users.findById(sameEmail.id);
        } else {
          user = users.create({ name: info.name || email.split("@")[0], email, googleSub: info.sub });
        }
      }
      return session(user);
    },

    /**
     * Starts a password reset. The response is always the same so that the endpoint cannot be used to find
     * out which emails are registered. There is no mailer yet: the link is written to the server log, and
     * outside production the token is also returned so the flow can be tested.
     */
    async requestPasswordReset({ email }) {
      const user = users.findByEmail(email);
      let devResetToken;
      if (user) {
        const token = randomBytes(32).toString("hex");
        const now = new Date();
        passwordResets.purge(now.toISOString());
        passwordResets.create(user.id, sha256(token), new Date(now.getTime() + config.resetTokenMinutes * 60000).toISOString());
        logger.info(`[password-reset] ${email} -> token: ${token} (valid ${config.resetTokenMinutes} min)`);
        if (!config.isProduction) devResetToken = token;
      }
      return { devResetToken };
    },

    async resetPassword({ token, newPassword }) {
      const now = new Date().toISOString();
      const reset = passwordResets.findValid(sha256(token), now);
      if (!reset) throw badRequest("This reset link is invalid or has expired.");
      const passwordHash = await hashPassword(newPassword);
      return withTransaction(db, () => {
        const user = users.setPassword(reset.userId, passwordHash);
        passwordResets.markUsed(reset.id, now);
        return session(user);
      });
    },
  };
}
