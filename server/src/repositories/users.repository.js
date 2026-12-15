const toUser = (r) =>
  r && {
    id: r.id,
    name: r.name,
    email: r.email,
    passwordHash: r.password_hash,
    googleSub: r.google_sub,
    role: r.role,
    dateOfBirth: r.date_of_birth,
    gender: r.gender,
    avatar: r.avatar,
    tokenVersion: r.token_version,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };

const UPDATABLE = { name: "name", email: "email", avatar: "avatar", dateOfBirth: "date_of_birth", gender: "gender" };
const TOUCH = "updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')";

export function createUsersRepository(db) {
  const byId = db.prepare("SELECT * FROM users WHERE id = ?");
  const byEmail = db.prepare("SELECT * FROM users WHERE email = ?");
  const byGoogle = db.prepare("SELECT * FROM users WHERE google_sub = ?");
  const insert = db.prepare(
    `INSERT INTO users (name, email, password_hash, google_sub, role, date_of_birth, gender)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const revokeSessions = db.prepare(`UPDATE users SET token_version = token_version + 1, ${TOUCH} WHERE id = ?`);
  const setPassword = db.prepare(
    `UPDATE users SET password_hash = ?, token_version = token_version + 1, ${TOUCH} WHERE id = ?`
  );
 
  const linkGoogle = db.prepare(
    `UPDATE users SET google_sub = ?, password_hash = NULL, token_version = token_version + 1, ${TOUCH} WHERE id = ?`
  );
  // An avatar is public only if its owner has written a review.
  const publicAvatar = db.prepare(
    `SELECT u.avatar FROM users u
      WHERE u.id = ? AND u.avatar IS NOT NULL AND EXISTS (SELECT 1 FROM reviews r WHERE r.user_id = u.id)`
  );
  const favoritesCount = db.prepare("SELECT COUNT(*) AS n FROM favorites WHERE user_id = ?");

  return {
    findById: (id) => toUser(byId.get(id)),
    findByEmail: (email) => toUser(byEmail.get(email)),
    findByGoogleSub: (sub) => toUser(byGoogle.get(sub)),

    create({ name, email, passwordHash = null, googleSub = null, role = "user", dateOfBirth = null, gender = null }) {
      const { lastInsertRowid } = insert.run(name, email, passwordHash, googleSub, role, dateOfBirth, gender);
      return toUser(byId.get(Number(lastInsertRowid)));
    },

  
    update(id, fields) {
      const keys = Object.keys(fields).filter((k) => k in UPDATABLE);
      if (keys.length) {
        const sql = `UPDATE users SET ${keys.map((k) => `${UPDATABLE[k]} = ?`).join(", ")}, ${TOUCH} WHERE id = ?`;
        db.prepare(sql).run(...keys.map((k) => fields[k] ?? null), id);
      }
      return toUser(byId.get(id));
    },
        linkGoogle(id, sub) {
      linkGoogle.run(sub, id);
      return toUser(byId.get(id));
    },
    revokeSessions(id) { revokeSessions.run(id); return toUser(byId.get(id)); },
    setPassword(id, passwordHash) {
      setPassword.run(passwordHash, id);
      return toUser(byId.get(id));
    },
  
    findPublicAvatar: (id) => publicAvatar.get(id)?.avatar ?? null,
    countFavorites: (id) => favoritesCount.get(id).n,
  };
}
