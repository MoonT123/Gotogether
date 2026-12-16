import { badRequest, notFound } from "../utils/errors.js";
import { paginationMeta } from "../utils/response.js";

export function createPlacesService({ repos }) {
  const { places } = repos;

  const categoryId = (name) => {
    const category = places.findCategoryByName(name);
    if (!category) {
      const valid = places.listCategories().map((c) => c.name).join(", ");
      throw badRequest(`Unknown category "${name}". Valid categories: ${valid}.`);
    }
    return category.id;
  };

  return {
    list(query, viewerId) {
      const { page, limit, sort, category, ...filters } = query;
      const { items, total } = places.list(
        { ...filters, categories: category },
        { sort, limit, offset: (page - 1) * limit },
        viewerId
      );
      return { items, meta: paginationMeta(total, page, limit) };
    },

    featured: (limit, viewerId) =>
      places.list({}, { sort: "rating", limit, offset: 0 }, viewerId).items,

    /** Quán được người dùng của app đánh giá tốt (không tính điểm Google có sẵn). */
    loved: (limit, viewerId) => places.loved(limit, viewerId),

    get(id, viewerId) {
      const place = places.findById(id, viewerId);
      if (!place) throw notFound("Place not found");
      return place;
    },

    categories: () => places.listCategories(),
    cities: () => places.listCities(),

    create({ category, ...fields }) {
      return places.create({ ...fields, categoryId: categoryId(category) });
    },

    update(id, { category, ...fields }) {
      const current = places.findById(id);
      if (!current) throw notFound("Place not found");
      const next = { ...fields };
      if (category !== undefined) next.categoryId = categoryId(category);
      const min = next.priceMin ?? current.priceMin;
      const max = next.priceMax ?? current.priceMax;
      // Quán từ catalogue chưa có giá (null): cho phép đặt một đầu trước.
      if (min !== null && max !== null && max < min) throw badRequest("priceMax must be greater than or equal to priceMin.");
      const lat = next.lat ?? current.lat;
      const lng = next.lng ?? current.lng;
      if ((lat === null) !== (lng === null)) throw badRequest("lat and lng must be set together.");
      return places.update(id, next);
    },

    remove(id) {
      if (!places.delete(id)) throw notFound("Place not found");
    },
  };
}
