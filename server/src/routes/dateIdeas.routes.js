import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { idParams } from "../validators/common.js";

export function createDateIdeasRouter({ controller, auth }) {
  const router = Router();
  router.get("/", controller.list);
  router.get("/:id", validate({ params: idParams }), controller.get);
<<<<<<< HEAD
  router.post("/:id/save", auth.requireAuth, validate({ params: idParams }), controller.save);
=======
  router.post("/:id/save", auth.requireAuth, auth.requireRole("user"), validate({ params: idParams }), controller.save);
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  return router;
}
