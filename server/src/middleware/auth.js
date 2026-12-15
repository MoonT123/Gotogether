import { verifyToken } from "../utils/token.js";
import { unauthorized, forbidden } from "../utils/errors.js";

export function createAuthMiddleware({ users, config }) {
  function resolveUser(req) {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) return null;
    const payload = verifyToken(token, config.jwtSecret);
    if (!payload) return null;
    const user = users.findById(Number(payload.sub));
  
    if (!user || user.tokenVersion !== payload.tv) return null;
    return user;
  }

  return {
    optionalAuth(req, _res, next) {
      req.user = resolveUser(req);
      next();
    },
    requireAuth(req, _res, next) {
      const user = resolveUser(req);
      if (!user) return next(unauthorized("Your session is missing or has expired. Please log in again."));
      req.user = user;
      next();
    },
    requireRole: (role) => (req, _res, next) => {
      if (!req.user) return next(unauthorized());
      if (req.user.role !== role) return next(forbidden());
      next();
    },
  };
}
