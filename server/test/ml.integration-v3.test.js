import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { migrate, MIGRATIONS } from "../src/db/schema.js";

function open() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  return db;
}

function fixture(db) {
  db.exec(`INSERT INTO categories(id,name) VALUES (1,'Restaurants');
    INSERT INTO users(id,name,email) VALUES (1,'Test User','test@example.invalid');
    INSERT INTO places(id,name,category_id,city,area,address,description,opening_hours,price_min,price_max)
      VALUES (7,'Test Place',1,'HCMC','District 1','Test address','Description','Open',100,200);
    INSERT INTO reviews(place_id,user_id,rating,comment) VALUES (7,1,5,'Test review');
    INSERT INTO favorites(user_id,place_id) VALUES (1,7);
    INSERT INTO date_ideas(id,title,description) VALUES (1,'Test Idea','Description');
    INSERT INTO date_idea_stops(idea_id,place_id,start_time,position) VALUES (1,7,'10:00',0);
    UPDATE sqlite_sequence SET seq = 99 WHERE name = 'places';`);
}

function assertMigrated(db, key, image) {
  const view = db.prepare("SELECT * FROM places_view WHERE id=7").get();
  assert.equal(view.place_key,key);
  assert.equal(view.source_id,key);
  assert.equal(view.image_url,image);
  assert.equal(view.lat,10.77);
  assert.equal(view.lng,106.7);
  assert.equal(view.review_count,1);
  assert.equal(view.rating,5);
  for (const table of ["reviews","favorites","date_idea_stops"]) {
    assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE place_id=7`).get().n,1);
  }
  assert.equal(db.prepare("PRAGMA user_version").get().user_version,3);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
  assert.equal(db.prepare("PRAGMA foreign_keys").get().foreign_keys,1);
  assert.equal(db.prepare("SELECT seq FROM sqlite_sequence WHERE name='places'").get().seq,99);
  // Incomplete catalogue data is legal; source id and place key remain unique.
  const insert = db.prepare(`INSERT INTO places(name,category_id,city,area,address,place_key,source_id,lat,lng)
    VALUES ('Other',1,'HCMC','District 1','Other address',?,?,10.77,106.7)`);
  const result = insert.run("ChIJ-other","ChIJ-other");
  assert.ok(Number(result.lastInsertRowid)>99);
  assert.throws(()=>insert.run(key,key));
  assert.throws(()=>insert.run("one","two"));
  migrate(db);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM places").get().n,2);
}

test("V3: fresh database can migrate from version zero", () => {
  const db = open();
  try {
    migrate(db);
    assert.equal(db.prepare("PRAGMA user_version").get().user_version,3);
    const columns=db.prepare("PRAGMA table_info(places)").all().map(r=>r.name);
    for (const c of ["place_key","source_id","image_url","lat","lng"]) assert.ok(columns.includes(c),c);
  } finally {db.close();}
});

test("V3: preserves main's V2 rows and source_id, image_url", () => {
  const db=open();
  try {
    db.exec(MIGRATIONS[0]);
    fixture(db);
    // Original main V2 SQL, including the view.
    db.exec(`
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
`);
    db.exec(`UPDATE places SET source_id='ChIJ-main',lat=10.77,lng=106.7,image_url='https://example.invalid/image.jpg' WHERE id=7;
      PRAGMA user_version=2;`);
    migrate(db);
    assertMigrated(db,"ChIJ-main","https://example.invalid/image.jpg");
  } finally {db.close();}
});

test("V3: preserves feature's V2 rows and place_key", () => {
  const db=open();
  try {
    db.exec(MIGRATIONS[0]);
    db.exec(MIGRATIONS[1]);
    fixture(db);
    db.exec(`UPDATE places SET place_key='ChIJ-feature',lat=10.77,lng=106.7 WHERE id=7;
      PRAGMA user_version=2;`);
    migrate(db);
    assertMigrated(db,"ChIJ-feature",null);
  } finally {db.close();}
});

test("V3: preserves V1 relationships during rebuild", () => {
  const db=open();
  try {
    db.exec(MIGRATIONS[0]);
    fixture(db);
    db.exec("PRAGMA user_version=1");
    migrate(db);
    assert.equal(db.prepare("SELECT seq FROM sqlite_sequence WHERE name='places'").get().seq,99);
    for (const table of ["reviews","favorites","date_idea_stops"]) {
      assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE place_id=7`).get().n,1);
    }
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
    assert.equal(db.prepare("PRAGMA user_version").get().user_version,3);
  } finally {db.close();}
});

test("V3: conflicting identifiers roll back instead of dropping data", () => {
  const db=open();
  try {
    db.exec(MIGRATIONS[0]);
    db.exec(MIGRATIONS[1]);
    fixture(db);
    db.exec(`ALTER TABLE places ADD COLUMN source_id TEXT;
      UPDATE places SET place_key='one',source_id='two' WHERE id=7;
      PRAGMA user_version=2;`);
    assert.throws(()=>migrate(db),/conflicting place identifiers/);
    assert.equal(db.prepare("PRAGMA user_version").get().user_version,2);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM reviews").get().n,1);
    assert.equal(db.prepare("PRAGMA foreign_keys").get().foreign_keys,1);
    assert.equal(db.prepare("SELECT source_id FROM places WHERE id=7").get().source_id,"two");
    assert.ok(!db.prepare("PRAGMA table_info(places)").all().some(r=>r.name==="image_url"));
  } finally {db.close();}
});
