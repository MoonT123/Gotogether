export const toPlace = (r) => ({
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
  placeKey: r.place_key ?? null, // spec 004: catalogue places have a key and coordinates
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

// "Loved on GoTogether": chỉ tính review của tài khoản thật trong app; tài khoản demo bị loại trừ.
// Điểm xếp hạng = (3 × 3,5 + tổng sao) / (3 + số review): coi như mỗi quán có sẵn 3 review 3,5 sao,
// nên 2 review 5 sao (4,1) không vượt được 10 review trung bình 4,8 (4,5).
const LOVED = `WITH app AS (
    SELECT r.place_id, COUNT(*) AS cnt, SUM(r.rating) AS total
      FROM reviews r JOIN users u ON u.id = r.user_id
     WHERE u.email NOT LIKE 'demo-reviewer-%@seed.gotogether.invalid'
     GROUP BY r.place_id HAVING COUNT(*) >= 2 AND AVG(r.rating) >= 4
  )
  SELECT s.*, ROUND(app.total * 1.0 / app.cnt, 1) AS app_rating, app.cnt AS app_review_count
    FROM app JOIN (${SELECT}) s ON s.id = app.place_id
   ORDER BY (3 * 3.5 + app.total) / (3 + app.cnt) DESC, app.cnt DESC, s.id ASC LIMIT ?`;

export function createPlacesRepository(db) {
  const loved = db.prepare(LOVED);
  const byId = db.prepare(`${SELECT} WHERE p.id = ?`);
  const categoryByName = db.prepare("SELECT id, name FROM categories WHERE name = ?");
  const insert = db.prepare(
    `INSERT INTO places (name, category_id, city, area, address, description, opening_hours, price_min, price_max, lat, lng)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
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
    lat: "lat", lng: "lng",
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

    loved: (limit, viewerId = null) => loved.all(viewerId, viewerId, limit)
      .map((r) => ({ ...toPlace(r), appRating: r.app_rating, appReviewCount: r.app_review_count })),

    findCategoryByName: (name) => categoryByName.get(name) ?? null,
    listCategories: () => categories.all().map((r) => ({ id: r.id, name: r.name, placeCount: r.place_count })),
    listCities: () => cities.all().map((r) => ({ name: r.city, placeCount: r.place_count })),

    create(p) {
      const { lastInsertRowid } = insert.run(
        p.name, p.categoryId, p.city, p.area, p.address, p.description, p.openingHours, p.priceMin, p.priceMax,
        p.lat ?? null, p.lng ?? null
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
