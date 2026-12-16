import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { idParams } from "../validators/common.js";
import { listPlacesQuery, featuredQuery, lovedQuery, createPlaceBody, updatePlaceBody } from "../validators/places.schemas.js";
import { listReviewsQuery, reviewBody } from "../validators/reviews.schemas.js";

export function createPlacesRouter({ places, reviews, auth }) {
  const router = Router();
  const admin = [auth.requireAuth, auth.requireRole("admin")];

  router.get("/", auth.optionalAuth, validate({ query: listPlacesQuery }), places.list);
  router.get("/featured", auth.optionalAuth, validate({ query: featuredQuery }), places.featured);
  router.get("/loved", auth.optionalAuth, validate({ query: lovedQuery }), places.loved);
  router.get("/:id", auth.optionalAuth, validate({ params: idParams }), places.get);
  router.post("/", ...admin, validate({ body: createPlaceBody }), places.create);
  router.patch("/:id", ...admin, validate({ params: idParams, body: updatePlaceBody }), places.update);
  router.delete("/:id", ...admin, validate({ params: idParams }), places.remove);

  router.get("/:id/reviews", validate({ params: idParams, query: listReviewsQuery }), reviews.list);
  router.post("/:id/reviews", auth.requireAuth, auth.requireRole("user"), validate({ params: idParams, body: reviewBody }), reviews.create);
  return router;
}
