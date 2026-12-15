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
<<<<<<< HEAD
ALTER TABLE places ADD COLUMN source_id TEXT;
ALTER TABLE places ADD COLUMN lat REAL;
ALTER TABLE places ADD COLUMN lng REAL;
ALTER TABLE places ADD COLUMN image_url TEXT;
CREATE UNIQUE INDEX idx_places_source ON places(source_id);
CREATE INDEX idx_places_geo ON places(lat, lng);

DROP VIEW places_view;
=======
DROP VIEW places_view;

CREATE TABLE places_new (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT NOT NULL,
  category_id    INTEGER NOT NULL REFERENCES categories(id),
  city           TEXT NOT NULL,
  area           TEXT NOT NULL,
  address        TEXT NOT NULL,
  description    TEXT,
  opening_hours  TEXT,
  price_min      INTEGER CHECK (price_min IS NULL OR price_min >= 0),
  price_max      INTEGER CHECK (price_max IS NULL OR price_min IS NULL OR price_max >= price_min),
  seed_rating    REAL    NOT NULL DEFAULT 0,
  seed_reviews   INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (${NOW}),
  updated_at     TEXT NOT NULL DEFAULT (${NOW}),
  -- Catalogue places from the ML export (NULL for the sample places).
  place_key      TEXT UNIQUE,
  lat            REAL CHECK (lat IS NULL OR lat BETWEEN -90 AND 90),
  lng            REAL CHECK (lng IS NULL OR lng BETWEEN -180 AND 180)
);

INSERT INTO places_new (id, name, category_id, city, area, address, description, opening_hours,
                        price_min, price_max, seed_rating, seed_reviews, created_at, updated_at)
SELECT id, name, category_id, city, area, address, description, opening_hours,
       price_min, price_max, seed_rating, seed_reviews, created_at, updated_at
FROM places;

DROP TABLE places;
ALTER TABLE places_new RENAME TO places;

CREATE INDEX idx_places_category ON places(category_id);
CREATE INDEX idx_places_city ON places(city);
CREATE INDEX idx_places_lat_lng ON places(lat, lng);

-- Same as V1, plus place_key, lat, lng.
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
CREATE VIEW places_view AS
SELECT
  p.id, p.name, c.id AS category_id, c.name AS category,
  p.city, p.area, p.address, p.description, p.opening_hours,
<<<<<<< HEAD
  p.price_min, p.price_max, p.lat, p.lng, p.image_url, p.source_id,
=======
  p.price_min, p.price_max,
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  p.seed_reviews + COALESCE(r.cnt, 0) AS review_count,
  CASE WHEN p.seed_reviews + COALESCE(r.cnt, 0) = 0 THEN 0.0
       ELSE ROUND((p.seed_rating * p.seed_reviews + COALESCE(r.total, 0)) * 1.0
                  / (p.seed_reviews + COALESCE(r.cnt, 0)), 1)
  END AS rating,
<<<<<<< HEAD
  p.created_at, p.updated_at
=======
  p.created_at, p.updated_at,
  p.place_key, p.lat, p.lng
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
FROM places p
JOIN categories c ON c.id = p.category_id
LEFT JOIN (SELECT place_id, COUNT(*) AS cnt, SUM(rating) AS total FROM reviews GROUP BY place_id) r
  ON r.place_id = p.id;
`;

<<<<<<< HEAD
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

=======
// V3 reconciles both released V2 variants (feature and main).
const SCHEMA_V3 = `
DROP VIEW places_view;

CREATE TABLE places_new (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT NOT NULL,
  category_id    INTEGER NOT NULL REFERENCES categories(id),
  city           TEXT NOT NULL,
  area           TEXT NOT NULL,
  address        TEXT NOT NULL,
  description    TEXT,
  opening_hours  TEXT,
  price_min      INTEGER CHECK (price_min IS NULL OR price_min >= 0),
  price_max      INTEGER CHECK (price_max IS NULL OR price_min IS NULL OR price_max >= price_min),
  seed_rating    REAL    NOT NULL DEFAULT 0,
  seed_reviews   INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (${NOW}),
  updated_at     TEXT NOT NULL DEFAULT (${NOW}),
  -- Catalogue places from the ML export (NULL for the sample places).
  place_key      TEXT UNIQUE,
  lat            REAL CHECK (lat IS NULL OR lat BETWEEN -90 AND 90),
  lng            REAL CHECK (lng IS NULL OR lng BETWEEN -180 AND 180),
  source_id      TEXT,
  image_url      TEXT,
  CHECK (place_key IS NULL OR source_id IS NULL OR place_key = source_id)
);

INSERT INTO places_new (id, name, category_id, city, area, address, description, opening_hours,
                        price_min, price_max, seed_rating, seed_reviews, created_at, updated_at,
                        place_key, lat, lng, source_id, image_url)
SELECT id, name, category_id, city, area, address, description, opening_hours,
       price_min, price_max, seed_rating, seed_reviews, created_at, updated_at,
       COALESCE(place_key, source_id), lat, lng, COALESCE(place_key, source_id), image_url
FROM places;

DROP TABLE places;
ALTER TABLE places_new RENAME TO places;

CREATE INDEX idx_places_category ON places(category_id);
CREATE INDEX idx_places_city ON places(city);
CREATE INDEX idx_places_lat_lng ON places(lat, lng);
CREATE UNIQUE INDEX idx_places_source ON places(source_id);

-- Unified place view for both API contracts.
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
  p.created_at, p.updated_at,
  p.place_key, p.lat, p.lng, p.source_id, p.image_url
FROM places p
JOIN categories c ON c.id = p.category_id
LEFT JOIN (SELECT place_id, COUNT(*) AS cnt, SUM(rating) AS total FROM reviews GROUP BY place_id) r
  ON r.place_id = p.id;
`;

// Either V2 may already be installed. Add only missing columns inside the V3 transaction.
function prepareV3(db) {
  const columns = new Set(db.prepare("PRAGMA table_info(places)").all().map((r) => r.name));
  for (const column of ["place_key", "source_id", "image_url"]) {
    if (!columns.has(column)) db.exec(`ALTER TABLE places ADD COLUMN ${column} TEXT`);
  }
  const mismatch = db.prepare(`SELECT id FROM places
    WHERE place_key IS NOT NULL AND source_id IS NOT NULL AND place_key <> source_id LIMIT 1`).get();
  if (mismatch) throw new Error(`V3: conflicting place identifiers on row ${mismatch.id}; reconcile before migration`);
  const duplicate = db.prepare(`SELECT 1 AS duplicate FROM places
    WHERE COALESCE(place_key, source_id) IS NOT NULL
    GROUP BY COALESCE(place_key, source_id) HAVING COUNT(*) > 1 LIMIT 1`).get();
  if (duplicate) throw new Error("V3: duplicate catalogue identifiers; reconcile rows before migration");
}

export const MIGRATIONS = [SCHEMA_V1, SCHEMA_V2, SCHEMA_V3];

export function migrate(db) {
  const current = db.prepare("PRAGMA user_version").get().user_version;
  if (current >= MIGRATIONS.length) return;
  db.exec("PRAGMA foreign_keys = OFF");
  try {
    if (db.prepare("PRAGMA foreign_keys").get().foreign_keys !== 0) {
      throw new Error("migrate must run outside an existing transaction");
    }
    for (let v = current; v < MIGRATIONS.length; v++) {
      db.exec("BEGIN");
      try {
        // Preserve AUTOINCREMENT high-water mark, even if the largest ID was deleted.
        const previousSeq = v > 0 ? db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'places'").get()?.seq : null;
        if (v === 2) prepareV3(db);
        db.exec(MIGRATIONS[v]);
        if (previousSeq != null) {
          const seq = db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'places'").get();
          if (!seq) db.prepare("INSERT INTO sqlite_sequence(name, seq) VALUES ('places', ?)").run(previousSeq);
          else if (seq.seq < previousSeq) db.prepare("UPDATE sqlite_sequence SET seq = ? WHERE name = 'places'").run(previousSeq);
        }
        const broken = db.prepare("PRAGMA foreign_key_check").all();
        if (broken.length) throw new Error(`migration ${v + 1} would break ${broken.length} foreign key link(s)`);
        db.exec(`PRAGMA user_version = ${v + 1}`);
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    }
  } finally {
    db.exec("PRAGMA foreign_keys = ON");
  }
}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
