import { conflict, forbidden, notFound } from "../utils/errors.js";
import { paginationMeta } from "../utils/response.js";
import { isUniqueViolation } from "../config/db.js";

export function createReviewsService({ repos }) {
  const { reviews, places } = repos;

  const summary = (placeId) => {
    const place = places.findById(placeId);
    return { rating: place.rating, reviewCount: place.reviewCount };
  };
  const requirePlace = (placeId) => {
    if (!places.findById(placeId)) throw notFound("Place not found");
  };

  return {
    list(placeId, { page, limit }) {
      requirePlace(placeId);
      const items = reviews.listByPlace(placeId, { limit, offset: (page - 1) * limit });
      return { items, meta: { ...paginationMeta(reviews.countByPlace(placeId), page, limit), ...summary(placeId) } };
    },

    create(placeId, user, { rating, comment }) {
      requirePlace(placeId);
      const duplicate = () => conflict("You have already reviewed this place. Edit your review instead.");
      if (reviews.findIdByUserAndPlace(user.id, placeId)) throw duplicate();
      try {
        const review = reviews.create({ placeId, userId: user.id, rating, comment });
        return { review, place: summary(placeId) };
      } catch (error) {
        if (isUniqueViolation(error)) throw duplicate();
        throw error;
      }
    },

    update(id, user, { rating, comment }) {
      const existing = reviews.findById(id);
      if (!existing) throw notFound("Review not found");
      if (existing.author.id !== user.id) throw forbidden("You can only edit your own reviews.");
      const review = reviews.update(id, { rating, comment });
      return { review, place: summary(existing.placeId) };
    },

    remove(id, user) {
      const existing = reviews.findById(id);
      if (!existing) throw notFound("Review not found");
      if (existing.author.id !== user.id && user.role !== "admin") {
        throw forbidden("You can only delete your own reviews.");
      }
      reviews.delete(id);
      return { place: summary(existing.placeId) };
    },
  };
}
