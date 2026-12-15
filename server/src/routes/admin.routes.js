import { Router } from "express";
import { ok } from "../utils/response.js";

/** Read-only admin data. Every route here requires the admin role. */
export function createAdminRouter({ db, auth }) {
  const router = Router();
  router.use(auth.requireAuth, auth.requireRole("admin"));
  const all = (sql) => db.prepare(sql).all();
  const count = (from) => db.prepare(`SELECT COUNT(*) AS n FROM ${from}`).get().n;

  router.get("/stats", (_req, res) =>
    ok(res, {
      totals: {
        users: count("users WHERE role = 'user'"),
        places: count("places"),
        reviews: count("reviews"),
        favorites: count("favorites"),
      },
      byCategory: all("SELECT category AS label, COUNT(*) AS value FROM places_view GROUP BY category ORDER BY value DESC"),
      byArea: all("SELECT area AS label, COUNT(*) AS value FROM places GROUP BY area ORDER BY value DESC LIMIT 8"),
    })
  );

  router.get("/users", (_req, res) =>
    ok(res, all(`SELECT id, name, email, role, created_at AS createdAt,
      (SELECT COUNT(*) FROM reviews r WHERE r.user_id = users.id) AS reviews
      FROM users ORDER BY id DESC LIMIT 200`))
  );

  router.get("/reviews", (_req, res) =>
    ok(res, all(`SELECT r.id, r.rating, r.comment, r.created_at AS createdAt, u.name AS author, p.name AS place
      FROM reviews r JOIN users u ON u.id = r.user_id JOIN places p ON p.id = r.place_id
      ORDER BY r.id DESC LIMIT 200`))
  );

  return router;
}
