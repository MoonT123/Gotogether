// GET /api/places/:id/route?from=lat,lng. Gắn ở /api, giống recommendations.routes.js.
import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { idParams } from "../validators/common.js";
import { routeQuery } from "../validators/directions.schemas.js";

export function createDirectionsRouter({ controller, limiter }) {
  const router = Router();
  // Gói Vietmap miễn phí giới hạn số lượt mỗi ngày, nên route này có giới hạn riêng, chặt hơn toàn API.
  router.get("/places/:id/route", limiter, validate({ params: idParams, query: routeQuery }), asyncHandler(controller.route));
  return router;
}
