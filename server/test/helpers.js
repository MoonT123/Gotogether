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

test("links to an existing account with the same verified email", async () => {
  const user = await t.newUser();
  tokenInfo = good({ sub: "google-sub-2", email: user.email });
  const res = await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-2" } });
  assert.equal(res.body.data.user.id, user.user.id);
});

test("rejects tokens for another client, unverified emails and Google errors", async () => {
  for (const body of [good({ aud: "someone-else" }).body, good({ email_verified: "false" }).body, good({ iss: "evil.com" }).body]) {
    tokenInfo = { body };
    assert.equal((await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-3" } })).status, 401);
  }
  tokenInfo = { ok: false, body: {} };
  assert.equal((await t.api("POST", "/api/auth/google", { body: { idToken: "valid-id-token-4" } })).status, 401);
});
