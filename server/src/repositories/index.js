import { createUsersRepository } from "./users.repository.js";
import { createPasswordResetsRepository } from "./passwordResets.repository.js";
import { createPlacesRepository } from "./places.repository.js";
import { createReviewsRepository } from "./reviews.repository.js";
import { createFavoritesRepository } from "./favorites.repository.js";
import { createDateIdeasRepository } from "./dateIdeas.repository.js";

export function createRepositories(db) {
  return {
    users: createUsersRepository(db),
    passwordResets: createPasswordResetsRepository(db),
    places: createPlacesRepository(db),
    reviews: createReviewsRepository(db),
    favorites: createFavoritesRepository(db),
    dateIdeas: createDateIdeasRepository(db),
  };
}
