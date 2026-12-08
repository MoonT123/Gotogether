import { hashPassword, verifyPassword } from "../utils/password.js";
import { conflict, forbidden, notFound } from "../utils/errors.js";
import { isUniqueViolation } from "../config/db.js";
import { toPublicUser } from "./auth.service.js";

export function createUsersService({ repos, authService }) {
  const { users } = repos;

  return {
    getProfile: (user) => toPublicUser(user, { favoritesCount: users.countFavorites(user.id) }),

    updateProfile(user, fields) {
      if (fields.email && fields.email !== user.email) {
        const other = users.findByEmail(fields.email);
        if (other && other.id !== user.id) throw conflict("An account with this email already exists.");
      }
      try {
        const updated = users.update(user.id, fields);
        return toPublicUser(updated, { favoritesCount: users.countFavorites(user.id) });
      } catch (error) {
        if (isUniqueViolation(error)) throw conflict("An account with this email already exists.");
        throw error;
      }
    },

    /** Changes the password and returns a fresh session; every older token stops working. */
    async changePassword(user, { currentPassword, newPassword }) {
      if (user.passwordHash) {
        if (!currentPassword) throw forbidden("Enter your current password.");
        if (!(await verifyPassword(currentPassword, user.passwordHash))) throw forbidden("Your current password is incorrect.");
      }
      const updated = users.setPassword(user.id, await hashPassword(newPassword));
      return authService.session(updated);
    },

    /** Returns { mime, buffer } for the user's photo, or throws 404. */
    getAvatar(id) {
      const user = users.findById(id);
      const m = user?.avatar && /^data:(image\/[a-z]+);base64,(.+)$/.exec(user.avatar);
      if (!m) throw notFound("This user has no profile photo.");
      return { mime: m[1], buffer: Buffer.from(m[2], "base64") };
    },
  };
}
