<<<<<<< HEAD
const toPlace = (r) => ({
=======
export const toPlace = (r) => ({
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  id: r.id,
  name: r.name,
  category: r.category,
  city: r.city,
  area: r.area,
  address: r.address,
  description: r.description,
  openingHours: r.opening_hours,
  priceMin: r.price_min,
  priceMax: r.price_max,
  lat: r.lat ?? null,
  lng: r.lng ?? null,
  imageUrl: r.image_url ?? null,
  sourceId: r.source_id ?? null,
  rating: r.rating,
  reviewCount: r.review_count,
  isFavorite: Boolean(r.is_favorite),
<<<<<<< HEAD
=======
  placeKey: r.place_key ?? null, // spec 004: catalogue places have a key and coordinates
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const ORDER = {
  popular: "review_count DESC, rating DESC, id ASC",
  rating: "rating DESC, review_count DESC, id ASC",
  price_asc: "price_min ASC, id ASC",
  price_desc: "price_min DESC, id ASC",
  newest: "created_at DESC, id DESC",
};

const escapeLike = (s) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
// One SELECT used everywhere so that every place carries the viewer's favorite flag.
const SELECT = "SELECT p.*, (? IS NOT NULL AND EXISTS (SELECT 1 FROM favorites f WHERE f.user_id = ? AND f.place_id = p.id)) AS is_favorite FROM places_view p";

function buildWhere({ q, city, categories = [], price, minRating }) {
  const where = [];
  const params = [];
  if (q) {
    const like = `%${escapeLike(q)}%`;
    where.push("(p.name LIKE ? ESCAPE '\\' OR p.area LIKE ? ESCAPE '\\' OR p.city LIKE ? ESCAPE '\\')");
    params.push(like, like, like);
  }
  if (city) { where.push("p.city = ? COLLATE NOCASE"); params.push(city); }
  if (categories.length) {
    where.push(`p.category COLLATE NOCASE IN (${categories.map(() => "?").join(",")})`);
    params.push(...categories);
  }
  if (price === "low") where.push("p.price_max > 0 AND p.price_min < 100000");
  if (price === "mid") where.push("p.price_max > 0 AND p.price_min BETWEEN 100000 AND 200000");
  if (price === "high") where.push("p.price_max > 0 AND p.price_min > 200000");
  if (minRating) { where.push("p.rating >= ?"); params.push(minRating); }
  return { sql: where.length ? ` WHERE ${where.join(" AND ")}` : "", params };
}

export function createPlacesRepository(db) {
  const byId = db.prepare(`${SELECT} WHERE p.id = ?`);
  const categoryByName = db.prepare("SELECT id, name FROM categories WHERE name = ?");
  const insert = db.prepare(
    `INSERT INTO places (name, category_id, city, area, address, description, opening_hours, price_min, price_max)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const remove = db.prepare("DELETE FROM places WHERE id = ?");
  const categories = db.prepare(
    `SELECT c.id, c.name, COUNT(p.id) AS place_count
       FROM categories c LEFT JOIN places p ON p.category_id = c.id
      GROUP BY c.id ORDER BY c.id`
  );
  const cities = db.prepare("SELECT city, COUNT(*) AS place_count FROM places GROUP BY city ORDER BY city");

  const COLUMNS = {
    name: "name", city: "city", area: "area", address: "address", description: "description",
    openingHours: "opening_hours", priceMin: "price_min", priceMax: "price_max", categoryId: "category_id",
  };

  return {
    findById(id, viewerId = null) {
      const row = byId.get(viewerId, viewerId, id);
      return row ? toPlace(row) : null;
    },

    list(filters, { sort = "popular", limit, offset }, viewerId = null) {
      const { sql, params } = buildWhere(filters);
      const total = db.prepare(`SELECT COUNT(*) AS n FROM places_view p${sql}`).get(...params).n;
      const rows = db
        .prepare(`${SELECT}${sql} ORDER BY ${ORDER[sort] || ORDER.popular} LIMIT ? OFFSET ?`)
        .all(viewerId, viewerId, ...params, limit, offset);
      return { items: rows.map(toPlace), total };
    },

    findCategoryByName: (name) => categoryByName.get(name) ?? null,
    listCategories: () => categories.all().map((r) => ({ id: r.id, name: r.name, placeCount: r.place_count })),
    listCities: () => cities.all().map((r) => ({ name: r.city, placeCount: r.place_count })),

    create(p) {
      const { lastInsertRowid } = insert.run(
        p.name, p.categoryId, p.city, p.area, p.address, p.description, p.openingHours, p.priceMin, p.priceMax
      );
      return this.findById(Number(lastInsertRowid));
    },

    update(id, fields) {
      const keys = Object.keys(fields).filter((k) => k in COLUMNS);
      if (keys.length) {
        const sql = `UPDATE places SET ${keys.map((k) => `${COLUMNS[k]} = ?`).join(", ")},
                     updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`;
        db.prepare(sql).run(...keys.map((k) => fields[k]), id);
      }
      return this.findById(id);
    },

    delete: (id) => remove.run(id).changes > 0,
  };
}
<<<<<<< HEAD

=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
