import { Router } from "express";
import { asyncHandler as h } from "../utils/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { registerBody, loginBody, googleBody, forgotBody, resetBody } from "../validators/auth.schemas.js";

export function createAuthRouter({ controller, auth, authLimiter }) {
  const router = Router();
  
  router.post("/register", authLimiter, validate({ body: registerBody }), h(controller.register));
  router.post("/login", authLimiter, validate({ body: loginBody }), h(controller.login));
  router.get("/google/config", controller.googleConfig);
  router.post("/google", authLimiter, validate({ body: googleBody }), h(controller.google));
  router.post("/forgot-password", authLimiter, validate({ body: forgotBody }), h(controller.forgotPassword));
  router.post("/reset-password", authLimiter, validate({ body: resetBody }), h(controller.resetPassword));
  router.post("/logout", auth.requireAuth, controller.logout);
  router.get("/me", auth.requireAuth, controller.me);
  return router;
}
