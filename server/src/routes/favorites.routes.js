import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { placeIdParams } from "../validators/common.js";
import { listFavoritesQuery } from "../validators/favorites.schemas.js";

export function createFavoritesRouter({ controller, auth }) {
  const router = Router();
<<<<<<< HEAD
  router.use(auth.requireAuth);
=======
  router.use(auth.requireAuth, auth.requireRole("user"));
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  router.get("/", validate({ query: listFavoritesQuery }), controller.list);
  router.put("/:placeId", validate({ params: placeIdParams }), controller.add);
  router.delete("/:placeId", validate({ params: placeIdParams }), controller.remove);
  return router;
}
