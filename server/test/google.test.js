import { test, before, after } from "node:test";
import assert from "node:assert/strict";

process.env.GOOGLE_CLIENT_ID = "client-123.apps.googleusercontent.com";
const { startServer } = await import("./helpers.js");

let t;
let tokenInfo;
const fakeFetch = async () => ({ ok: tokenInfo.ok !== false, status: 200, json: async () => tokenInfo.body });
const good = (extra = {}) => ({
  body: {
    aud: process.env.GOOGLE_CLIENT_ID, iss: "https://accounts.google.com", email_verified: "true",
    sub: "google-sub-1", email: "Google.User@Example.com", name: "Google User", ...extra,
  },
});

before(async () => { t = await startServer({ fetchImpl: fakeFetch }); });
after(() => t.close());

test("creates an account, then signs in to the same one", async () => {
  tokenInfo = good();
  const first = await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-1" } });
  assert.equal(first.status, 200);
  assert.equal(first.body.data.user.email, "google.user@example.com");
  assert.equal(first.body.data.user.hasPassword, false);

  const second = await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-1" } });
  assert.equal(second.body.data.user.id, first.body.data.user.id);

  // Password login is impossible for Google-only accounts
  const login = await t.api("POST", "/api/auth/login", { body: { email: "google.user@example.com", password: "whatever1" } });
  assert.equal(login.status, 401);

  // They can set a first password without a current one
  const set = await t.api("PUT", "/api/users/me/password", { token: first.body.data.token, body: { newPassword: "my-new-pass" } });
  assert.equal(set.status, 200);
});

test("does not silently link Google to an existing password account", async () => {
  const existing = await t.newUser();
  const loginBefore = await t.api("POST", "/api/auth/login", { body: { email: existing.email, password: existing.password } });
  assert.equal(loginBefore.status, 200);

  tokenInfo = good({ sub: "google-sub-existing-email", email: existing.email });
  const attempt = await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-existing" } });
  assert.equal(attempt.status, 401);
  assert.match(attempt.body.message, /sign in with your password/i);

  // Existing password credentials and sessions remain valid; Google was not linked.
  assert.equal((await t.api("POST", "/api/auth/login", { body: { email: existing.email, password: existing.password } })).status, 200);
  assert.equal((await t.api("GET", "/api/users/me", { token: loginBefore.body.data.token })).status, 200);
});

test("a Google-only account must set a password before it can change its email", async () => {
  tokenInfo = good({ sub: "google-sub-solo", email: "solo@example.com" });
  const login = await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-8" } });
  assert.equal(login.body.data.user.hasPassword, false);
  const { token } = login.body.data;

  const blocked = await t.api("PATCH", "/api/users/me", { token, body: { email: "solo.new@example.com", currentPassword: "anything-1" } });
  assert.equal(blocked.status, 403);
  assert.match(blocked.body.message, /set a password/i);
  // Other profile fields stay editable
  assert.equal((await t.api("PATCH", "/api/users/me", { token, body: { name: "Solo" } })).status, 200);

  const set = await t.api("PUT", "/api/users/me/password", { token, body: { newPassword: "solo-first-pass" } });
  assert.equal(set.status, 200);
  const changed = await t.api("PATCH", "/api/users/me", {
    token: set.body.data.token,
    body: { email: "solo.new@example.com", currentPassword: "solo-first-pass" },
  });
  assert.equal(changed.status, 200);
});

test("another Google identity with the same email never replaces the one already linked", async () => {
  tokenInfo = good({ sub: "google-sub-A", email: "shared@example.com" });
  const first = await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-6" } });
  assert.equal(first.status, 200);

  tokenInfo = good({ sub: "google-sub-B", email: "shared@example.com" });
  assert.equal((await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-7" } })).status, 401);

  tokenInfo = good({ sub: "google-sub-A", email: "shared@example.com" });
  const back = await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-6" } });
  assert.equal(back.status, 200);
  assert.equal(back.body.data.user.id, first.body.data.user.id);
});

test("rejects tokens for another client, unverified emails and Google errors", async () => {
  for (const body of [good({ aud: "someone-else" }).body, good({ email_verified: "false" }).body, good({ iss: "evil.com" }).body]) {
    tokenInfo = { body };
    assert.equal((await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-3" } })).status, 401);
  }
  tokenInfo = { ok: false, body: {} };
  assert.equal((await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-4" } })).status, 401);
});
