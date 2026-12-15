import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createAuthController } from "../controllers/auth.controller.js";
import { createUsersController } from "../controllers/users.controller.js";
import { createPlacesController } from "../controllers/places.controller.js";
import { createReviewsController } from "../controllers/reviews.controller.js";
import { createFavoritesController } from "../controllers/favorites.controller.js";
import { createDateIdeasController } from "../controllers/dateIdeas.controller.js";
import { createAuthRouter } from "./auth.routes.js";
import { createUsersRouter } from "./users.routes.js";
import { createPlacesRouter } from "./places.routes.js";
import { createReviewsRouter } from "./reviews.routes.js";
import { createFavoritesRouter } from "./favorites.routes.js";
import { createDateIdeasRouter } from "./dateIdeas.routes.js";
<<<<<<< HEAD

export function createApiRouter({ services, auth, limiters }) {
=======
import { createRecommendationsController } from "../controllers/recommendations.controller.js";
import { createRecommendationsRouter } from "./recommendations.routes.js";

import { createAdminRouter } from "./admin.routes.js";

export function createApiRouter({ db, services, auth, limiters }) {
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  const places = createPlacesController({ places: services.places });
  const router = Router();

  router.use("/auth", createAuthRouter({ controller: createAuthController({ auth: services.auth, users: services.users }), auth, authLimiter: limiters.auth }));
  router.use("/users", createUsersRouter({ controller: createUsersController({ users: services.users }), auth, authLimiter: limiters.auth }));
  router.get("/categories", places.categories);
  router.get("/cities", places.cities);
<<<<<<< HEAD
=======
  // spec 004: /recommendations and /places/:id/similar (calls the ML API, with fallback)
  router.use(createRecommendationsRouter({ controller: createRecommendationsController({ recommendations: services.recommendations }), auth }));
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  router.use("/places", createPlacesRouter({ places, reviews: createReviewsController({ reviews: services.reviews }), auth }));
  router.use("/reviews", createReviewsRouter({ controller: createReviewsController({ reviews: services.reviews }), auth }));
  router.use("/favorites", createFavoritesRouter({ controller: createFavoritesController({ favorites: services.favorites }), auth }));
  router.use("/date-ideas", createDateIdeasRouter({ controller: createDateIdeasController({ dateIdeas: services.dateIdeas }), auth }));
<<<<<<< HEAD
=======
  router.use("/admin", createAdminRouter({ db, auth }));
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  return router;
}
