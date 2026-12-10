import { Router } from "express";
import { asyncHandler as h } from "../utils/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { idParams } from "../validators/common.js";
import { updateProfileBody, changePasswordBody } from "../validators/users.schemas.js";

export function createUsersRouter({ controller, auth, authLimiter }) {
  const router = Router();
  router.get("/me", auth.requireAuth, controller.me);
  router.patch("/me", auth.requireAuth, validate({ body: updateProfileBody }), controller.update);
  router.put("/me/password", authLimiter, auth.requireAuth, validate({ body: changePasswordBody }), h(controller.changePassword));
  router.get("/:id/avatar", validate({ params: idParams }), controller.avatar);
  return router;
}
