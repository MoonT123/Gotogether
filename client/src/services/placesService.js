import {
  getPlaces as fetchPlacesApi,
  getFeaturedPlaces as fetchFeaturedPlacesApi,
  getPlace as fetchPlaceApi
} from './api';

export const toDisplayPlace = (place) => {
  if (!place) return null;

  const hasPrice =
    place.priceMin != null &&
    place.priceMax != null &&
    !(place.priceMin === 0 && place.priceMax === 0);

  return {
    ...place,
    cat: place.category ?? place.cat ?? 'Restaurants',
    n: place.reviewCount ?? place.n ?? 0,
    rating: Number(place.rating ?? 0),
    min: hasPrice ? place.priceMin / 1000 : place.min ?? null,
    max: hasPrice ? place.priceMax / 1000 : place.max ?? null,
    hours: place.openingHours ?? place.hours ?? 'Not available',
    desc: place.description ?? place.desc ?? '',
    addr: place.address ?? place.addr ?? ''
  };
};

export async function fetchPlaces(params = {}) {
  const response = await fetchPlacesApi(params);
  return {
    items: (response.data || []).map(toDisplayPlace),
    meta: response.meta || { page: 1, limit: 24, total: 0, totalPages: 1 }
  };
}

export async function fetchFeaturedPlaces(limit = 4) {
  const response = await fetchFeaturedPlacesApi(limit);
  return (response.data || []).map(toDisplayPlace);
}

export async function fetchPlaceById(id) {
  const response = await fetchPlaceApi(id);
  return toDisplayPlace(response.data);
}
