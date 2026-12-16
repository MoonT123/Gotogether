import { test } from "node:test";
import assert from "node:assert/strict";
const { openDatabase } = await import("../src/config/db.js");
const { migrate } = await import("../src/db/schema.js");
const { seedIfEmpty } = await import("../src/db/seed.js");
const { DEMO_REVIEWS, seedDemoReviewsIfMissing } = await import("../src/db/demoReviews.js");
const { createPlacesRepository } = await import("../src/repositories/places.repository.js");

function databaseWithSamplePlaces() {
  const db = openDatabase(":memory:");
  migrate(db);
  seedIfEmpty(db);
  return db;
}

test("demo review seed adds eight labelled reviews per fictional sample place only once", () => {
  const db = databaseWithSamplePlaces();
  try {
    const inserted = seedDemoReviewsIfMissing(db);
    assert.equal(inserted, Object.keys(DEMO_REVIEWS).length * 8);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM reviews").get().n, inserted);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users WHERE email LIKE 'demo-reviewer-%@seed.gotogether.invalid'").get().n, 8);

    for (const [name] of Object.entries(DEMO_REVIEWS)) {
      const count = db.prepare(`SELECT COUNT(*) AS n FROM reviews r JOIN places p ON p.id = r.place_id WHERE p.name = ?`).get(name).n;
      assert.equal(count, 8, `${name} should have eight demo reviews`);
    }

    const demoUsers = db.prepare("SELECT name, password_hash FROM users WHERE email LIKE 'demo-reviewer-%@seed.gotogether.invalid'").all();
    assert.ok(demoUsers.every((u) => u.name.endsWith("(Demo)") && u.password_hash === null));
    assert.equal(seedDemoReviewsIfMissing(db), 0, "a second run must not create duplicates");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM reviews").get().n, inserted);
  } finally {
    db.close();
  }
});

test("demo seed preserves existing user reviews and never adds fake reviews to catalogue places", () => {
  const db = databaseWithSamplePlaces();
  try {
    const firstPlace = db.prepare("SELECT id FROM places WHERE name = ?").get("The Honey Window");
    const realUserId = Number(db.prepare(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, NULL)"
    ).run("Real Reviewer", "real-reviewer@example.invalid").lastInsertRowid);
    db.prepare("INSERT INTO reviews (place_id, user_id, rating, comment) VALUES (?, ?, ?, ?)")
      .run(firstPlace.id, realUserId, 5, "Review written by a real app account.");

    const categoryId = db.prepare("SELECT id FROM categories WHERE name = ?").get("Restaurants").id;
    const catalogueId = Number(db.prepare(`
      INSERT INTO places (place_key, source_id, name, category_id, city, area, address, seed_rating, seed_reviews)
      VALUES ('catalogue-demo-key', 'catalogue-demo-key', 'Catalogue Place', ?, 'Ho Chi Minh City', 'District 1', '1 Test Road', 0, 0)
    `).run(categoryId).lastInsertRowid);

    const inserted = seedDemoReviewsIfMissing(db);
    assert.equal(inserted, (Object.keys(DEMO_REVIEWS).length - 1) * 8);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM reviews WHERE place_id = ?").get(firstPlace.id).n, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM reviews WHERE place_id = ?").get(catalogueId).n, 0);
    assert.equal(seedDemoReviewsIfMissing(db), 0);
  } finally {
    db.close();
  }
});

test("demo reviews do not qualify places for Loved on GoTogether", () => {
  const db = databaseWithSamplePlaces();
  try {
    seedDemoReviewsIfMissing(db);
    assert.equal(createPlacesRepository(db).loved(20).length, 0);
  } finally {
    db.close();
  }
});
