import fs from "node:fs";
import { parse } from "csv-parse/sync";
import { withTransaction } from "../config/db.js";

<<<<<<< HEAD
/**
 * Imports ml/data/processed/<snapshot>/catalogue.csv into the `places` table.
 * Column names follow ml/catalogue/DATA_DICTIONARY.md.
 *
 * NOT imported on purpose: reviews.csv (it holds real reviewer IDs and must never
 * be loaded into a shared database), phone, website and Google's raw JSON blobs.
 */

const CITY = "Ho Chi Minh City"; // every place in the catalogue is inside the HCMC zones
=======
const CITY = "Ho Chi Minh City"; 
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

// catalogue `venue` -> category name used by this app
const VENUE_TO_CATEGORY = {
  restaurant: "Restaurants",
  "café": "Coffee Shops",
  cafe: "Coffee Shops",
  "bubble tea": "Coffee Shops",
};

const clean = (v) => (typeof v === "string" ? v.trim() : "");
const num = (v) => {
  const s = clean(v);
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const parseJson = (v) => {
  try { return clean(v) ? JSON.parse(v) : null; } catch { return null; }
};
const tagList = (v) => clean(v).split(";").map((t) => t.trim()).filter(Boolean);

/** "Quận 1" from complete_address.borough, else the zone id (Z1, Z2, Z3). */
function areaOf(row) {
  const address = parseJson(row.complete_address);
  return clean(address?.borough) || clean(row.zone) || "";
}

/** One short line for the UI. The catalogue has no description, so build one from category and tags. */
function descriptionOf(row) {
  const parts = [clean(row.category), ...tagList(row.cuisine_tags), ...tagList(row.dietary_tags)];
<<<<<<< HEAD
  return [...new Set(parts.filter(Boolean))].join(" · ") || "Restaurant";
=======
  return [...new Set(parts.filter(Boolean))].join(" · ") || null;
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
}

/** open_hours is Google's JSON (one entry per weekday). Show one line when every day is the same. */
function openingHoursOf(row) {
  const hours = parseJson(row.open_hours);
<<<<<<< HEAD
  if (!hours || typeof hours !== "object") return "Not available";
  const values = Object.values(hours).map((v) => (Array.isArray(v) ? v.join(", ") : String(v)));
  const unique = [...new Set(values.filter(Boolean))];
  if (unique.length === 1) return unique[0].slice(0, 60);
  return unique.length ? "Varies by day" : "Not available";
=======
  if (!hours || typeof hours !== "object") return null;
  const values = Object.values(hours).map((v) => (Array.isArray(v) ? v.join(", ") : String(v)));
  const unique = [...new Set(values.filter(Boolean))];
  if (unique.length === 1) return unique[0].slice(0, 60);
  return unique.length ? "Varies by day" : null;
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
}

export function importCatalogue(db, csvPath) {
  const rows = parse(fs.readFileSync(csvPath, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
    relax_column_count: false,
  });

  let inserted = 0, updated = 0, skipped = 0;

  withTransaction(db, () => {
    const categoryIds = new Map(
      db.prepare("SELECT id, name FROM categories").all().map((c) => [c.name.toLowerCase(), c.id])
    );
<<<<<<< HEAD
    const addCategory = db.prepare("INSERT INTO categories (name) VALUES (?)");
    const exists = db.prepare("SELECT 1 FROM places WHERE source_id = ?");
    const upsert = db.prepare(`
      INSERT INTO places (source_id, name, category_id, city, area, address, description, opening_hours,
                          price_min, price_max, seed_rating, seed_reviews, lat, lng)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)
      ON CONFLICT(source_id) DO UPDATE SET
        name = excluded.name, category_id = excluded.category_id, area = excluded.area,
        address = excluded.address, description = excluded.description,
        opening_hours = excluded.opening_hours, seed_rating = excluded.seed_rating,
        seed_reviews = excluded.seed_reviews, lat = excluded.lat, lng = excluded.lng,
=======
    const exists = db.prepare("SELECT 1 FROM places WHERE place_key = ?");
    const upsert = db.prepare(`
      INSERT INTO places (place_key, source_id, name, category_id, city, area, address, description, opening_hours,
                          price_min, price_max, seed_rating, seed_reviews, lat, lng)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?)
      ON CONFLICT(place_key) DO UPDATE SET
        source_id = excluded.source_id, name = excluded.name, category_id = excluded.category_id,
        city = excluded.city, area = excluded.area, address = excluded.address,
        description = COALESCE(places.description, excluded.description),
        opening_hours = COALESCE(excluded.opening_hours, places.opening_hours),
        seed_rating = excluded.seed_rating, seed_reviews = excluded.seed_reviews,
        lat = COALESCE(excluded.lat, places.lat), lng = COALESCE(excluded.lng, places.lng),
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`);

    for (const row of rows) {
      const key = clean(row.place_key);
      const name = clean(row.name);
      if (!key || !name) { skipped += 1; continue; }

      const categoryName = VENUE_TO_CATEGORY[clean(row.venue).toLowerCase()] || "Restaurants";
      if (!categoryIds.has(categoryName.toLowerCase())) {
<<<<<<< HEAD
        categoryIds.set(categoryName.toLowerCase(), Number(addCategory.run(categoryName).lastInsertRowid));
=======
        throw new Error(`category "${categoryName}" is missing: seed the database first (npm run seed)`);
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
      }

      // Without a rating the review count is meaningless for averaging, so store neither.
      const rating = num(row.rating);
      const reviews = rating === null ? 0 : Math.max(0, Math.trunc(num(row.review_count) ?? 0));

      if (exists.get(key)) updated += 1; else inserted += 1;
      upsert.run(
<<<<<<< HEAD
        key, name, categoryIds.get(categoryName.toLowerCase()), CITY, areaOf(row), clean(row.address),
=======
        key, key, name, categoryIds.get(categoryName.toLowerCase()), CITY, areaOf(row), clean(row.address),
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
        descriptionOf(row), openingHoursOf(row), rating ?? 0, reviews, num(row.latitude), num(row.longitude)
      );
    }
  });

  return { inserted, updated, skipped };
}
