  export function createFavoritesRepository(db) {
  const insert = db.prepare("INSERT OR IGNORE INTO favorites (user_id, place_id) VALUES (?, ?)");
  const remove = db.prepare("DELETE FROM favorites WHERE user_id = ? AND place_id = ?");
  const count = db.prepare("SELECT COUNT(*) AS n FROM favorites WHERE user_id = ?");
  const placeIds = db.prepare("SELECT place_id FROM favorites WHERE user_id = ? ORDER BY rowid DESC");
  const listIds = db.prepare("SELECT place_id FROM favorites WHERE user_id = ? ORDER BY rowid DESC LIMIT ?");

  return {
    /** Returns true when the place was newly saved. */
    add: (userId, placeId) => insert.run(userId, placeId).changes > 0,
    remove: (userId, placeId) => remove.run(userId, placeId).changes > 0,
    count: (userId) => count.get(userId).n,
    // Most recently saved first.
    placeIds: (userId, limit) =>
      (limit ? listIds.all(userId, limit) : placeIds.all(userId)).map((r) => r.place_id),
  };
}
