import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.js";

let t;
before(async () => { t = await startServer(); });
after(() => t.close());

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

test("profile: update name/email, photo upload and removal", async () => {
  const a = await t.newUser("Anh");
  const b = await t.newUser("Binh");

  assert.equal((await t.api("PATCH", "/api/users/me", { token: a.token, body: {} })).status, 400);
  assert.equal((await t.api("PATCH", "/api/users/me", { token: a.token, body: { email: b.email, currentPassword: a.password } })).status, 409);
  assert.equal((await t.api("PATCH", "/api/users/me", { token: a.token, body: { name: "  " } })).status, 400);
  // a password alone is not an update
  assert.equal((await t.api("PATCH", "/api/users/me", { token: a.token, body: { currentPassword: a.password } })).status, 400);

  const upd = await t.api("PATCH", "/api/users/me", {
    token: a.token,
    body: { name: "Anh Tran", email: "anh.new@example.com", gender: "Male", currentPassword: a.password },
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.data.name, "Anh Tran");
  assert.equal(upd.body.data.email, "anh.new@example.com");

  for (const avatar of ["http://x/y.png", "data:text/html;base64,PGgxPg==", "data:image/png;base64,PGgxPg=="]) {
    assert.equal((await t.api("PATCH", "/api/users/me", { token: a.token, body: { avatar } })).status, 400, avatar);
  }

  const withPhoto = await t.api("PATCH", "/api/users/me", { token: a.token, body: { avatar: PNG } });
  assert.equal(withPhoto.status, 200);
  assert.equal(withPhoto.body.data.avatar, PNG);

  const removed = await t.api("PATCH", "/api/users/me", { token: a.token, body: { avatar: null } });
  assert.equal(removed.body.data.avatar, null);
});

test("changing the email needs the current password", async () => {
  const u = await t.newUser("Chi");
  const patch = (body) => t.api("PATCH", "/api/users/me", { token: u.token, body });

  assert.equal((await patch({ email: "chi.new@example.com" })).status, 403);
  assert.equal((await patch({ email: "chi.new@example.com", currentPassword: "not-my-password" })).status, 403);
  assert.equal((await t.api("GET", "/api/users/me", { token: u.token })).body.data.email, u.email);

  // Sending the unchanged email (the profile form always does) or other fields needs no password
  assert.equal((await patch({ email: u.email.toUpperCase(), name: "Chi Le" })).status, 200);
  assert.equal((await patch({ gender: "Female" })).status, 200);

  const changed = await patch({ email: "Chi.New@Example.com", currentPassword: u.password });
  assert.equal(changed.status, 200);
  assert.equal(changed.body.data.email, "chi.new@example.com");
  assert.equal((await t.api("POST", "/api/auth/login", { body: { email: "chi.new@example.com", password: u.password } })).status, 200);

  // The password check comes first, so the "email already taken" answer cannot be used to probe for accounts
  const other = await t.newUser();
  assert.equal((await patch({ email: other.email })).status, 403);
});

test("profile photos are public only for reviewers, and every miss looks the same", async () => {
  const u = await t.newUser("Duc");
  const url = `/api/users/${u.user.id}/avatar`;
  const miss = await t.api("GET", "/api/users/999999/avatar");
  assert.equal(miss.status, 404);

  await t.api("PATCH", "/api/users/me", { token: u.token, body: { avatar: PNG } });
  // Has a photo, but has not reviewed anything, so the photo is not public and the answer matches a missing id
  const hidden = await t.api("GET", url);
  assert.equal(hidden.status, 404);
  assert.equal(hidden.text, miss.text);

  // Once the user has a review, that review shows their photo URL, and the photo is served
  const review = await t.api("POST", "/api/places/2/reviews", { token: u.token, body: { rating: 5, comment: "Lovely." } });
  assert.equal(review.status, 201);
  assert.equal(review.body.data.review.author.avatarUrl, url);
  const served = await t.api("GET", url);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get("content-type"), "image/png");
  assert.equal(served.headers.get("cross-origin-resource-policy"), "cross-origin");

  // Removing the photo takes it down again
  await t.api("PATCH", "/api/users/me", { token: u.token, body: { avatar: null } });
  assert.equal((await t.api("GET", url)).status, 404);
});

test("change password: needs the current one, rotates the session", async () => {
  const u = await t.newUser();
  assert.equal((await t.api("PUT", "/api/users/me/password", { token: u.token, body: { newPassword: "brand-new-1" } })).status, 403);
  assert.equal((await t.api("PUT", "/api/users/me/password", { token: u.token, body: { currentPassword: "wrong", newPassword: "brand-new-1" } })).status, 403);
  assert.equal((await t.api("PUT", "/api/users/me/password", { token: u.token, body: { currentPassword: u.password, newPassword: "abc" } })).status, 400);
  assert.equal((await t.api("PUT", "/api/users/me/password", { token: u.token, body: { currentPassword: u.password, newPassword: "brand-new-1", confirmNewPassword: "nope" } })).status, 400);

  const ok = await t.api("PUT", "/api/users/me/password", { token: u.token, body: { currentPassword: u.password, newPassword: "brand-new-1" } });
  assert.equal(ok.status, 200);
  assert.equal((await t.api("GET", "/api/users/me", { token: u.token })).status, 401); // old token revoked
  assert.equal((await t.api("GET", "/api/users/me", { token: ok.body.data.token })).status, 200);
  assert.equal((await t.api("POST", "/api/auth/login", { body: { email: u.email, password: "brand-new-1" } })).status, 200);
});

test("favorites: add (idempotent), list newest first, flags, remove", async () => {
  const u = await t.newUser();
  assert.equal((await t.api("GET", "/api/favorites", { token: u.token })).body.data.length, 0);

  const add1 = await t.api("PUT", "/api/favorites/3", { token: u.token });
  assert.deepEqual([add1.body.data.isFavorite, add1.body.data.added, add1.body.data.count], [true, true, 1]);
  const again = await t.api("PUT", "/api/favorites/3", { token: u.token });
  assert.deepEqual([again.body.data.added, again.body.data.count], [false, 1]);
  await t.api("PUT", "/api/favorites/5", { token: u.token });

  assert.equal((await t.api("PUT", "/api/favorites/999", { token: u.token })).status, 404);
  assert.equal((await t.api("PUT", "/api/favorites/abc", { token: u.token })).status, 400);

  const list = await t.api("GET", "/api/favorites", { token: u.token });
  assert.deepEqual(list.body.data.map((p) => p.id), [5, 3]);
  assert.ok(list.body.data.every((p) => p.isFavorite));
  assert.equal(list.body.meta.total, 2);
  assert.equal((await t.api("GET", "/api/favorites?limit=1", { token: u.token })).body.data.length, 1);

  const place = await t.api("GET", "/api/places/3", { token: u.token });
  assert.equal(place.body.data.isFavorite, true);
  const anon = await t.api("GET", "/api/places/3");
  assert.equal(anon.body.data.isFavorite, false);
  const other = await t.newUser();
  assert.equal((await t.api("GET", "/api/places/3", { token: other.token })).body.data.isFavorite, false);

  assert.equal((await t.api("GET", "/api/users/me", { token: u.token })).body.data.favoritesCount, 2);
  const del = await t.api("DELETE", "/api/favorites/3", { token: u.token });
  assert.deepEqual([del.body.data.removed, del.body.data.count], [true, 1]);
  assert.equal((await t.api("DELETE", "/api/favorites/3", { token: u.token })).body.data.removed, false);
});

test("saving a date idea adds all of its places once", async () => {
  const u = await t.newUser();
  await t.api("PUT", "/api/favorites/1", { token: u.token });
  assert.equal((await t.api("POST", "/api/date-ideas/1/save")).status, 401);
  const res = await t.api("POST", "/api/date-ideas/1/save", { token: u.token }); // places 1, 9, 3
  assert.deepEqual([res.body.data.added, res.body.data.count], [2, 3]);
  const again = await t.api("POST", "/api/date-ideas/1/save", { token: u.token });
  assert.deepEqual([again.body.data.added, again.body.data.count], [0, 3]);
  assert.equal((await t.api("POST", "/api/date-ideas/99/save", { token: u.token })).status, 404);
});

test("reviews: post, validation, duplicate, live rating, list, edit, delete", async () => {
  const a = await t.newUser("Alice");
  const b = await t.newUser("Bob");
  const before = (await t.api("GET", "/api/places/9")).body.data; // 4.3 over 132 reviews

  assert.equal((await t.api("POST", "/api/places/9/reviews", { body: { rating: 5, comment: "hi" } })).status, 401);
  assert.equal((await t.api("POST", "/api/places/9/reviews", { token: a.token, body: { rating: 5, comment: "   " } })).status, 400);
  assert.equal((await t.api("POST", "/api/places/9/reviews", { token: a.token, body: { rating: 6, comment: "x" } })).status, 400);
  assert.equal((await t.api("POST", "/api/places/9/reviews", { token: a.token, body: { rating: 5, comment: "x".repeat(501) } })).status, 400);
  assert.equal((await t.api("POST", "/api/places/999/reviews", { token: a.token, body: { rating: 5, comment: "x" } })).status, 404);

  const post = await t.api("POST", "/api/places/9/reviews", { token: a.token, body: { rating: 5, comment: "  Lovely ride!  " } });
  assert.equal(post.status, 201);
  assert.equal(post.body.data.review.comment, "Lovely ride!");
  assert.equal(post.body.data.review.author.name, "Alice");
  assert.equal(post.body.data.place.reviewCount, before.reviewCount + 1);

  assert.equal((await t.api("POST", "/api/places/9/reviews", { token: a.token, body: { rating: 1, comment: "again" } })).status, 409);

  await t.api("POST", "/api/places/9/reviews", { token: b.token, body: { rating: 1, comment: "Too sunny." } });
  const after = (await t.api("GET", "/api/places/9")).body.data;
  const expected = Math.round(((4.3 * 132 + 5 + 1) / 134) * 10) / 10;
  assert.equal(after.reviewCount, 134);
  assert.equal(after.rating, expected);

  const list = await t.api("GET", "/api/places/9/reviews");
  assert.deepEqual(list.body.data.map((r) => r.author.name), ["Bob", "Alice"]);
  assert.equal(list.body.meta.total, 2);
  assert.equal((await t.api("GET", "/api/places/999/reviews")).status, 404);

  const id = post.body.data.review.id;
  assert.equal((await t.api("PUT", `/api/reviews/${id}`, { token: b.token, body: { rating: 1, comment: "hijack" } })).status, 403);
  const edit = await t.api("PUT", `/api/reviews/${id}`, { token: a.token, body: { rating: 4, comment: "Still lovely" } });
  assert.equal(edit.status, 200);
  assert.equal(edit.body.data.review.rating, 4);

  assert.equal((await t.api("DELETE", `/api/reviews/${id}`, { token: b.token })).status, 403);
  const del = await t.api("DELETE", `/api/reviews/${id}`, { token: a.token });
  assert.equal(del.body.data.place.reviewCount, 133);
  assert.equal((await t.api("DELETE", `/api/reviews/${id}`, { token: a.token })).status, 404);

  // An admin can remove anyone's review
  const bobReview = list.body.data[0].id;
  assert.equal((await t.api("DELETE", `/api/reviews/${bobReview}`, { token: await t.adminToken() })).status, 200);
  assert.equal((await t.api("GET", "/api/places/9")).body.data.reviewCount, 132);
});

test("admin: manage places; regular users are refused", async () => {
  const user = await t.newUser();
  const admin = await t.adminToken();
  const body = {
    name: "Test Tea House", category: "coffee shops", city: "Hue", area: "Old Town", address: "1 Tea Street, Hue",
    description: "Quiet tea for two.", openingHours: "08:00 – 20:00", priceMin: 30000, priceMax: 90000,
  };

  assert.equal((await t.api("POST", "/api/places", { body })).status, 401);
  assert.equal((await t.api("POST", "/api/places", { token: user.token, body })).status, 403);
  assert.equal((await t.api("POST", "/api/places", { token: admin, body: { ...body, category: "Spaceships" } })).status, 400);
  assert.equal((await t.api("POST", "/api/places", { token: admin, body: { ...body, priceMax: 10 } })).status, 400);
  assert.equal((await t.api("POST", "/api/places", { token: admin, body: { ...body, priceMin: "30000" } })).status, 400);

  const created = await t.api("POST", "/api/places", { token: admin, body });
  assert.equal(created.status, 201);
  const { id } = created.body.data;
  assert.equal(created.body.data.category, "Coffee Shops");
  assert.equal(created.body.data.rating, 0);
  assert.equal(created.body.data.reviewCount, 0);

  // a brand-new place gets its rating purely from user reviews
  await t.api("POST", `/api/places/${id}/reviews`, { token: user.token, body: { rating: 4, comment: "Nice." } });
  const rated = (await t.api("GET", `/api/places/${id}`)).body.data;
  assert.deepEqual([rated.rating, rated.reviewCount], [4, 1]);

  assert.equal((await t.api("PATCH", `/api/places/${id}`, { token: user.token, body: { name: "x" } })).status, 403);
  assert.equal((await t.api("PATCH", `/api/places/${id}`, { token: admin, body: {} })).status, 400);
  assert.equal((await t.api("PATCH", `/api/places/${id}`, { token: admin, body: { priceMax: 1000 } })).status, 400);
  const patched = await t.api("PATCH", `/api/places/${id}`, { token: admin, body: { name: "Renamed", priceMax: 120000, category: "Cinemas" } });
  assert.equal(patched.status, 200);
  assert.deepEqual([patched.body.data.name, patched.body.data.priceMax, patched.body.data.category], ["Renamed", 120000, "Cinemas"]);

  assert.equal((await t.api("DELETE", `/api/places/${id}`, { token: user.token })).status, 403);
  assert.equal((await t.api("DELETE", `/api/places/${id}`, { token: admin })).status, 204);
  assert.equal((await t.api("GET", `/api/places/${id}`)).status, 404);
  assert.equal((await t.api("DELETE", `/api/places/${id}`, { token: admin })).status, 404);
});
