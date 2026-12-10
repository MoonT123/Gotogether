import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { idParams } from "../validators/common.js";
import { reviewBody } from "../validators/reviews.schemas.js";

export function createReviewsRouter({ controller, auth }) {
  const router = Router();
  router.put("/:id", auth.requireAuth, validate({ params: idParams, body: reviewBody }), controller.update);
  router.delete("/:id", auth.requireAuth, validate({ params: idParams }), controller.remove);
  return router;
}
