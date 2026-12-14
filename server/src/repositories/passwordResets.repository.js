export function createPasswordResetsRepository(db) {
  const clear = db.prepare("DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL");
  const insert = db.prepare("INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)");
  const find = db.prepare(
    "SELECT id, user_id FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?"
  );
  const markUsed = db.prepare(
    "UPDATE password_resets SET used_at = ? WHERE id = ? AND used_at IS NULL AND expires_at > ?"
  );
  const purge = db.prepare("DELETE FROM password_resets WHERE expires_at < ? OR used_at IS NOT NULL");

  return {
    
    create(userId, tokenHash, expiresAt) {
      clear.run(userId);
      insert.run(userId, tokenHash, expiresAt);
    },
    findValid(tokenHash, nowIso) {
      const row = find.get(tokenHash, nowIso);
      return row && { id: row.id, userId: row.user_id };
    },
  
    markUsed: (id, nowIso) => markUsed.run(nowIso, id, nowIso).changes === 1,
    purge: (nowIso) => purge.run(nowIso),
  };
}
