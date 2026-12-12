const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";

const SCHEMA_V1 = `
CREATE TABLE users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash  TEXT,
  google_sub     TEXT UNIQUE,
  role           TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  date_of_birth  TEXT,
  gender         TEXT,
  avatar         TEXT,
  token_version  INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (${NOW}),
  updated_at     TEXT NOT NULL DEFAULT (${NOW})
);

CREATE TABLE password_resets (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TEXT NOT NULL,
  used_at     TEXT,
  created_at  TEXT NOT NULL DEFAULT (${NOW})
);

CREATE TABLE categories (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  name  TEXT NOT NULL UNIQUE COLLATE NOCASE
);

CREATE TABLE places (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT NOT NULL,
  category_id    INTEGER NOT NULL REFERENCES categories(id),
  city           TEXT NOT NULL,
  area           TEXT NOT NULL,
  address        TEXT NOT NULL,
  description    TEXT NOT NULL,
  opening_hours  TEXT NOT NULL,
  price_min      INTEGER NOT NULL CHECK (price_min >= 0),
  price_max      INTEGER NOT NULL CHECK (price_max >= price_min),
  -- Rating/review count that existed before users started reviewing in this app.
  seed_rating    REAL    NOT NULL DEFAULT 0,
  seed_reviews   INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (${NOW}),
  updated_at     TEXT NOT NULL DEFAULT (${NOW})
);
CREATE INDEX idx_places_category ON places(category_id);
CREATE INDEX idx_places_city ON places(city);

CREATE TABLE reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id    INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  user_id     INTEGER NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (${NOW}),
  updated_at  TEXT NOT NULL DEFAULT (${NOW}),
  UNIQUE (place_id, user_id)
);
CREATE INDEX idx_reviews_place ON reviews(place_id, created_at);

CREATE TABLE favorites (
  user_id     INTEGER NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  place_id    INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (${NOW}),
  PRIMARY KEY (user_id, place_id)
);

CREATE TABLE date_ideas (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT NOT NULL,
  description  TEXT NOT NULL,
  position     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE date_idea_stops (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  idea_id     INTEGER NOT NULL REFERENCES date_ideas(id) ON DELETE CASCADE,
  place_id    INTEGER NOT NULL REFERENCES places(id)     ON DELETE CASCADE,
  start_time  TEXT NOT NULL,
  position    INTEGER NOT NULL
);
CREATE INDEX idx_stops_idea ON date_idea_stops(idea_id, position);

-- Places joined with their category and the live rating (seed data + user reviews).
CREATE VIEW places_view AS
SELECT
  p.id, p.name, c.id AS category_id, c.name AS category,
  p.city, p.area, p.address, p.description, p.opening_hours,
  p.price_min, p.price_max,
  p.seed_reviews + COALESCE(r.cnt, 0) AS review_count,
  CASE WHEN p.seed_reviews + COALESCE(r.cnt, 0) = 0 THEN 0.0
       ELSE ROUND((p.seed_rating * p.seed_reviews + COALESCE(r.total, 0)) * 1.0
                  / (p.seed_reviews + COALESCE(r.cnt, 0)), 1)
  END AS rating,
  p.created_at, p.updated_at
FROM places p
JOIN categories c ON c.id = p.category_id
LEFT JOIN (SELECT place_id, COUNT(*) AS cnt, SUM(rating) AS total FROM reviews GROUP BY place_id) r
  ON r.place_id = p.id;
`;

const SCHEMA_V2 = `
ALTER TABLE places ADD COLUMN source_id TEXT;
ALTER TABLE places ADD COLUMN lat REAL;
ALTER TABLE places ADD COLUMN lng REAL;
ALTER TABLE places ADD COLUMN image_url TEXT;
CREATE UNIQUE INDEX idx_places_source ON places(source_id);
CREATE INDEX idx_places_geo ON places(lat, lng);

DROP VIEW places_view;
CREATE VIEW places_view AS
SELECT
  p.id, p.name, c.id AS category_id, c.name AS category,
  p.city, p.area, p.address, p.description, p.opening_hours,
  p.price_min, p.price_max, p.lat, p.lng, p.image_url, p.source_id,
  p.seed_reviews + COALESCE(r.cnt, 0) AS review_count,
  CASE WHEN p.seed_reviews + COALESCE(r.cnt, 0) = 0 THEN 0.0
       ELSE ROUND((p.seed_rating * p.seed_reviews + COALESCE(r.total, 0)) * 1.0
                  / (p.seed_reviews + COALESCE(r.cnt, 0)), 1)
  END AS rating,
  p.created_at, p.updated_at
FROM places p
JOIN categories c ON c.id = p.category_id
LEFT JOIN (SELECT place_id, COUNT(*) AS cnt, SUM(rating) AS total FROM reviews GROUP BY place_id) r
  ON r.place_id = p.id;
`;

const MIGRATIONS = [SCHEMA_V1, SCHEMA_V2];

/** Applies pending migrations, tracked through PRAGMA user_version. */
export function migrate(db) {
  const current = db.prepare("PRAGMA user_version").get().user_version;
  for (let v = current; v < MIGRATIONS.length; v++) {
    db.exec("BEGIN");
    try {
      db.exec(MIGRATIONS[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}

