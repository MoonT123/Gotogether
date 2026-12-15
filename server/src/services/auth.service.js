import { createHash, randomBytes } from "node:crypto";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { signToken } from "../utils/token.js";
import { AppError, conflict, unauthorized, badRequest } from "../utils/errors.js";
import { isUniqueViolation, withTransaction } from "../config/db.js";
import { logger } from "../utils/logger.js";

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const GOOGLE_TOKENINFO = "https://oauth2.googleapis.com/tokeninfo?id_token=";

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
          // Never attach a Google identity to an existing password account based on
          // matching email alone. Account linking must require an authenticated flow.
          throw unauthorized("An account already exists for this email. Sign in with your password first.");
        }
        user = users.create({ name: info.name || email.split("@")[0], email, googleSub: info.sub });
      }
      return session(user);
    },

    async logout(user) {
      users.revokeSessions(user.id);
      return { message: "Logged out." };
    },

    async requestPasswordReset({ email }) {
      const user = users.findByEmail(email);
      let devResetToken;
      if (user) {
        const token = randomBytes(32).toString("hex");
        const now = new Date();
        passwordResets.purge(now.toISOString());
        passwordResets.create(user.id, sha256(token), new Date(now.getTime() + config.resetTokenMinutes * 60000).toISOString());
        if (config.isProduction) {
          
          logger.warn(`[password-reset] A reset was requested for user #${user.id}, but no mailer is configured, so nothing was sent.`);
        } else {
          logger.info(`[password-reset] ${email} -> token: ${token} (valid ${config.resetTokenMinutes} min)`);
          devResetToken = token;
        }
      }
      return { devResetToken };
    },

    async resetPassword({ token, newPassword }) {
      const tokenHash = sha256(token);
      const invalid = () => badRequest("This reset link is invalid or has expired.");

      const reset = passwordResets.findValid(tokenHash, new Date().toISOString());
      if (!reset) throw invalid();
      const passwordHash = await hashPassword(newPassword);
      return withTransaction(db, () => {
       
        if (!passwordResets.markUsed(reset.id, new Date().toISOString())) throw invalid();
        const user = users.setPassword(reset.userId, passwordHash);
        return session(user);
      });
    },
  };
}
