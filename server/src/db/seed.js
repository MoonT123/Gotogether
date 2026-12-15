import { withTransaction } from "../config/db.js";
import { hashPassword } from "../utils/password.js";
import { CATEGORIES, PLACES, DATE_IDEAS } from "./seedData.js";

/** Inserts the sample categories, places and date ideas when the database is empty. */
export function seedIfEmpty(db) {
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM categories").get();
  if (n > 0) return false;

  withTransaction(db, () => {
    const addCategory = db.prepare("INSERT INTO categories (name) VALUES (?)");
    const categoryIds = new Map();
    for (const name of CATEGORIES) categoryIds.set(name, Number(addCategory.run(name).lastInsertRowid));

    const addPlace = db.prepare(
      `INSERT INTO places (name, category_id, city, area, address, description, opening_hours,
                           price_min, price_max, seed_rating, seed_reviews)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const placeIds = PLACES.map((p) =>
      Number(
        addPlace.run(
          p.name, categoryIds.get(p.category), p.city, p.area, p.address, p.description,
          p.openingHours, p.priceMin, p.priceMax, p.seedRating, p.seedReviews
        ).lastInsertRowid
      )
    );

    const addIdea = db.prepare("INSERT INTO date_ideas (title, description, position) VALUES (?, ?, ?)");
    const addStop = db.prepare(
      "INSERT INTO date_idea_stops (idea_id, place_id, start_time, position) VALUES (?, ?, ?, ?)"
    );
    DATE_IDEAS.forEach((idea, i) => {
      const ideaId = Number(addIdea.run(idea.title, idea.description, i).lastInsertRowid);
      idea.stops.forEach(([time, placeNo], j) => addStop.run(ideaId, placeIds[placeNo - 1], time, j));
    });
  });
  return true;
}

<<<<<<< HEAD
/** Creates the first admin account from ADMIN_EMAIL / ADMIN_PASSWORD (only if it doesn't exist yet). */
export async function ensureAdmin(db, { email, password }) {
  if (!email || !password) return false;
  const existing = db.prepare("SELECT id, role FROM users WHERE email = ?").get(email.toLowerCase());
  if (existing) {
    if (existing.role !== "admin") db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(existing.id);
    return false;
  }
  const hash = await hashPassword(password);
  db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')").run(
    "Administrator", email.toLowerCase(), hash
  );
  return true;
=======
/** Creates an admin only if the email is not registered. */
export async function ensureAdmin(db, { email, password }) {
  if (!email || !password) return false;

  const normalizedEmail = email.toLowerCase();

  const existing = db.prepare(
    "SELECT id FROM users WHERE email = ?"
  ).get(normalizedEmail);

  if (existing) return false;

  const hash = await hashPassword(password);

  const result = db.prepare(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES (?, ?, ?, 'admin')
     ON CONFLICT(email) DO NOTHING`
  ).run("Administrator", normalizedEmail, hash);

  return result.changes > 0;
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
}
