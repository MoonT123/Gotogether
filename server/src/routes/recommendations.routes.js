// Route gợi ý (spec 004 FR-14, FR-15, plan D-B7). Gắn ở /api.
// /places/:id/similar không đụng router places của nhóm: "/:id" của họ chỉ khớp MỘT đoạn đường dẫn.
import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { idParams } from "../validators/common.js";
import { recommendationsQuery, similarQuery } from "../validators/recommendations.schemas.js";

export function createRecommendationsRouter({ controller, auth }) {
  const router = Router();
  // optionalAuth: đăng nhập thì có isFavorite đúng; không đăng nhập vẫn dùng được.
  // asyncHandler: lỗi trong hàm async được chuyển cho errorHandler thay vì làm treo request.
  router.get("/recommendations", auth.optionalAuth, validate({ query: recommendationsQuery }),
    asyncHandler(controller.recommend));
  router.get("/places/:id/similar", auth.optionalAuth, validate({ params: idParams, query: similarQuery }),
    asyncHandler(controller.similar));
  return router;
}
