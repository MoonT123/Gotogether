import { hashPassword, verifyPassword } from "../utils/password.js";
import { conflict, forbidden, notFound } from "../utils/errors.js";
import { isUniqueViolation } from "../config/db.js";
import { toPublicUser } from "./auth.service.js";

export function createUsersService({ repos, authService }) {
  const { users } = repos;

  return {
    getProfile: (user) => toPublicUser(user, { favoritesCount: users.countFavorites(user.id) }),

    async updateProfile(user, { currentPassword, ...fields }) {
      const changingEmail = fields.email !== undefined && fields.email.toLowerCase() !== user.email.toLowerCase();
      if (changingEmail) {
        
        if (!user.passwordHash) throw forbidden("Set a password for your account before changing your email.");
        if (!currentPassword) throw forbidden("Enter your current password to change your email.");
        if (!(await verifyPassword(currentPassword, user.passwordHash))) throw forbidden("Your current password is incorrect.");
      }
      if (changingEmail) {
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

    async changePassword(user, { currentPassword, newPassword }) {
      if (user.passwordHash) {
        if (!currentPassword) throw forbidden("Enter your current password.");
        if (!(await verifyPassword(currentPassword, user.passwordHash))) throw forbidden("Your current password is incorrect.");
      }
      const updated = users.setPassword(user.id, await hashPassword(newPassword));
      return authService.session(updated);
    },

    getAvatar(id) {
      const avatar = users.findPublicAvatar(id);
      const m = avatar && /^data:(image\/[a-z]+);base64,(.+)$/.exec(avatar);
      if (!m) throw notFound("Profile photo not found.");
      return { mime: m[1], buffer: Buffer.from(m[2], "base64") };
    },
  };
}
