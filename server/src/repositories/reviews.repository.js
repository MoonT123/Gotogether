const toReview = (r) => ({
  id: r.id,
  placeId: r.place_id,
  rating: r.rating,
  comment: r.comment,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  author: {
    id: r.user_id,
    name: r.author_name,
    avatarUrl: r.has_avatar ? `/api/users/${r.user_id}/avatar` : null,
  },
});

const SELECT = `SELECT r.*, u.name AS author_name, (u.avatar IS NOT NULL) AS has_avatar
                  FROM reviews r JOIN users u ON u.id = r.user_id`;

export function createReviewsRepository(db) {
  const byId = db.prepare(`${SELECT} WHERE r.id = ?`);
  const byUserAndPlace = db.prepare("SELECT id FROM reviews WHERE user_id = ? AND place_id = ?");
  const listByPlace = db.prepare(`${SELECT} WHERE r.place_id = ? ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?`);
  const countByPlace = db.prepare("SELECT COUNT(*) AS n FROM reviews WHERE place_id = ?");
  const insert = db.prepare("INSERT INTO reviews (place_id, user_id, rating, comment) VALUES (?, ?, ?, ?)");
  const update = db.prepare(
    `UPDATE reviews SET rating = ?, comment = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`
  );
  const remove = db.prepare("DELETE FROM reviews WHERE id = ?");

  return {
    findById: (id) => { const r = byId.get(id); return r ? toReview(r) : null; },
    findIdByUserAndPlace: (userId, placeId) => byUserAndPlace.get(userId, placeId)?.id ?? null,
    listByPlace: (placeId, { limit, offset }) => listByPlace.all(placeId, limit, offset).map(toReview),
    countByPlace: (placeId) => countByPlace.get(placeId).n,
    create({ placeId, userId, rating, comment }) {
      const { lastInsertRowid } = insert.run(placeId, userId, rating, comment);
      return this.findById(Number(lastInsertRowid));
    },
    update(id, { rating, comment }) {
      update.run(rating, comment, id);
      return this.findById(id);
    },
    delete: (id) => remove.run(id).changes > 0,
    /** Raw owner id lookup used for permission checks. */
    ownerOf: (id) => byId.get(id)?.user_id ?? null,
  };
}
