import { createAuthService } from "./auth.service.js";
import { createUsersService } from "./users.service.js";
import { createPlacesService } from "./places.service.js";
import { createReviewsService } from "./reviews.service.js";
import { createFavoritesService } from "./favorites.service.js";
import { createDateIdeasService } from "./dateIdeas.service.js";

export function createServices({ db, repos, config, fetchImpl }) {
  const auth = createAuthService({ db, repos, config, fetchImpl });
  return {
    auth,
    users: createUsersService({ repos, authService: auth }),
    places: createPlacesService({ repos }),
    reviews: createReviewsService({ repos }),
    favorites: createFavoritesService({ repos }),
    dateIdeas: createDateIdeasService({ db, repos }),
  };
}
