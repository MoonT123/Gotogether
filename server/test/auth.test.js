import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.js";

let t;
before(async () => { t = await startServer(); });
after(() => t.close());

const valid = { name: "Linh Nguyễn", email: "Linh@Example.com", password: "secret123" };

test("register validates input with friendly messages", async () => {
  const cases = [
    [{ ...valid, name: "" }, /full name/i],
    [{ ...valid, email: "nope" }, /you@example\.com/],
    [{ ...valid, password: "123" }, /at least 8/],
    [{ ...valid, password: "1234567" }, /at least 8/],
    [{ ...valid, confirmPassword: "different" }, /do not match/],
    [{ ...valid, dateOfBirth: "2999-01-01" }, /future/],
    [{ ...valid, dateOfBirth: "2000-02-31" }, /does not exist/],
    [{ ...valid, gender: "Robot" }, /Gender must be/],
    [{}, /./],
  ];
  for (const [body, pattern] of cases) {
    const res = await t.api("POST", "/api/auth/register", { body });
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.match(res.body.message, pattern);
  }
});

test("register, duplicate email, login, me", async () => {
  const reg = await t.api("POST", "/api/auth/register", {
    body: { ...valid, confirmPassword: "secret123", dateOfBirth: "1999-05-20", gender: "Female" },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.data.user.email, "linh@example.com");
  assert.equal(reg.body.data.user.role, "user");
  assert.equal(reg.body.data.user.dateOfBirth, "1999-05-20");
  assert.ok(reg.body.data.token);
  assert.equal(JSON.stringify(reg.body).includes("passwordHash"), false);
  assert.equal(JSON.stringify(reg.body).includes("scrypt$"), false);

  const dup = await t.api("POST", "/api/auth/register", { body: { ...valid, email: "LINH@example.com" } });
  assert.equal(dup.status, 409);

  const login = await t.api("POST", "/api/auth/login", { body: { email: "linh@EXAMPLE.com", password: "secret123" } });
  assert.equal(login.status, 200);

  const me = await t.api("GET", "/api/users/me", { token: login.body.data.token });
  assert.equal(me.status, 200);
  assert.equal(me.body.data.name, "Linh Nguyễn");
  assert.equal(me.body.data.favoritesCount, 0);
  assert.equal((await t.api("GET", "/api/auth/me", { token: login.body.data.token })).status, 200);
});

test("login failures are generic", async () => {
  const wrongPw = await t.api("POST", "/api/auth/login", { body: { email: "linh@example.com", password: "wrong-password" } });
  const unknown = await t.api("POST", "/api/auth/login", { body: { email: "ghost@example.com", password: "wrong-password" } });
  assert.equal(wrongPw.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrongPw.body.message, unknown.body.message);
});

test("protected routes need a valid token", async () => {
  assert.equal((await t.api("GET", "/api/users/me")).status, 401);
  assert.equal((await t.api("GET", "/api/favorites")).status, 401);
  assert.equal((await t.api("GET", "/api/users/me", { token: "garbage" })).status, 401);

  const { token } = await t.newUser();
  const [h, b, s] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ sub: "1", tv: 0, exp: 9999999999 })).toString("base64url");
  assert.equal((await t.api("GET", "/api/users/me", { token: `${h}.${forged}.${s}` })).status, 401);
  assert.equal((await t.api("GET", "/api/users/me", { token: `${h}.${b}.${s}x` })).status, 401);
  assert.equal((await t.api("POST", "/api/auth/logout", { token })).status, 200);
  assert.equal((await t.api("GET", "/api/users/me", { token })).status, 401);
});

test("forgot + reset password flow", async () => {
  const user = await t.newUser();

  // Same answer for unknown emails (no account enumeration)
  const unknown = await t.api("POST", "/api/auth/forgot-password", { body: { email: "nobody@example.com" } });
  assert.equal(unknown.status, 200);
  assert.equal(unknown.body.data.devResetToken, undefined);

  const forgot = await t.api("POST", "/api/auth/forgot-password", { body: { email: user.email } });
  assert.equal(forgot.status, 200);
  assert.equal(forgot.body.data.message, unknown.body.data.message);
  const token = forgot.body.data.devResetToken;
  assert.ok(token);

  assert.equal((await t.api("POST", "/api/auth/reset-password", { body: { token: "x".repeat(64), newPassword: "newpass123" } })).status, 400);
  assert.equal((await t.api("POST", "/api/auth/reset-password", { body: { token, newPassword: "abc" } })).status, 400);

  const reset = await t.api("POST", "/api/auth/reset-password", { body: { token, newPassword: "newpass123" } });
  assert.equal(reset.status, 200);

  // Old session and old password stop working, new password works, token is single-use
  assert.equal((await t.api("GET", "/api/users/me", { token: user.token })).status, 401);
  assert.equal((await t.api("POST", "/api/auth/login", { body: { email: user.email, password: user.password } })).status, 401);
  assert.equal((await t.api("POST", "/api/auth/login", { body: { email: user.email, password: "newpass123" } })).status, 200);
  assert.equal((await t.api("POST", "/api/auth/reset-password", { body: { token, newPassword: "another123" } })).status, 400);
});

test("a reset token works exactly once, even for concurrent requests", async () => {
  const user = await t.newUser();
  const forgot = await t.api("POST", "/api/auth/forgot-password", { body: { email: user.email } });
  const token = forgot.body.data.devResetToken;

  const attempts = ["racer-pass-1", "racer-pass-2", "racer-pass-3", "racer-pass-4"];
  const results = await Promise.all(
    attempts.map(async (newPassword) => ({ newPassword, res: await t.api("POST", "/api/auth/reset-password", { body: { token, newPassword } }) }))
  );
  assert.deepEqual(results.map((r) => r.res.status).sort(), [200, 400, 400, 400]);

  // Only the request that won the race changed the password
  const winner = results.find((r) => r.res.status === 200).newPassword;
  for (const newPassword of attempts) {
    const login = await t.api("POST", "/api/auth/login", { body: { email: user.email, password: newPassword } });
    assert.equal(login.status, newPassword === winner ? 200 : 401, newPassword);
  }
});

test("Google sign-in answers 501 when it is not configured", async () => {
  const res = await t.api("POST", "/api/auth/google", { body: { idToken: "some-google-id-token" } });
  assert.equal(res.status, 501);
});
