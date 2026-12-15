
import {
  PLACES,
  priceOk
} from '../data/places';

export const getPlaceById = (id) => {
  return PLACES.find(
    (place) => place.id === Number(id)
  );
};

export function filterPlaces(filters) {
  const query = filters.q.trim().toLowerCase();

  return PLACES
    .filter((place) => {
      const matchesQuery =
        !query ||
        `${place.name} ${place.area} ${place.city}`
          .toLowerCase()
          .includes(query);

      const matchesCity =
        !filters.city ||
        place.city === filters.city;

      const matchesCategory =
        !filters.cats.length ||
        filters.cats.includes(place.cat);

      const matchesPrice =
        priceOk(place, filters.price);

      const matchesRating =
        place.rating >= filters.rating;

      return (
        matchesQuery &&
        matchesCity &&
        matchesCategory &&
        matchesPrice &&
        matchesRating
      );
    })
    .sort((a, b) => {
      return filters.sort === 'rating'
        ? b.rating - a.rating
        : b.n - a.n;
    });
}
