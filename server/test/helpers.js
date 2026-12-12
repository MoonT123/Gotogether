// Shared HTTP test helper. Always use an isolated, in-memory SQLite database.
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";

// Configure before dynamically importing env.js and app.js.
process.env.NODE_ENV = "test";
process.env.DATABASE_PATH = ":memory:";
process.env.JWT_SECRET = "test-only-secret-0d61459a1dcd42a18cc41b65e993";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.CLIENT_URLS = "http://localhost:5173";
// google.test.js sets this explicit fake ID before importing the helper.
// Other tests must not accidentally inherit a real Google client ID from .env.
if (process.env.GOOGLE_CLIENT_ID !== "client-123.apps.googleusercontent.com") {
  process.env.GOOGLE_CLIENT_ID = "";
}

const { createApp } = await import("../src/app.js");
const { openDatabase } = await import("../src/config/db.js");
const { migrate } = await import("../src/db/schema.js");
const { seedIfEmpty, ensureAdmin } = await import("../src/db/seed.js");

const ADMIN_EMAIL = "integration-admin@example.invalid";
const ADMIN_PASSWORD = "test-admin-password-004";

export async function startServer({ fetchImpl } = {}) {
  const db = openDatabase(":memory:");
  let server;
  try {
    migrate(db);
    seedIfEmpty(db);
    assert.equal(await ensureAdmin(db, { email: ADMIN_EMAIL, password: ADMIN_PASSWORD }), true);
    const app = createApp({ db, fetchImpl });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const url = `http://127.0.0.1:${server.address().port}`;
    let closed = false;

    async function api(method, pathname, { token, body, rawBody, headers = {} } = {}) {
      const requestHeaders = new Headers(headers);
      if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
      const init = { method, headers: requestHeaders };
      if (rawBody !== undefined || body !== undefined) {
        if (!requestHeaders.has("Content-Type")) requestHeaders.set("Content-Type", "application/json");
        init.body = rawBody !== undefined ? rawBody : JSON.stringify(body);
      }
      const res = await fetch(url + pathname, init);
      const text = await res.text();
      const isJson = (res.headers.get("content-type") || "").includes("application/json");
      return { status: res.status, body: isJson && text ? JSON.parse(text) : null, text, headers: res.headers };
    }

    async function newUser(name = "Test User") {
      const email = `test-${randomUUID()}@example.com`;
      const password = "test-user-password-004";
      const res = await api("POST", "/api/auth/register", {
        body: { name, email, password, confirmPassword: password },
      });
      assert.equal(res.status, 201, `test user registration failed (${res.status})`);
      assert.ok(res.body.data.token);
      return { user: res.body.data.user, token: res.body.data.token, email, password };
    }

    async function adminToken() {
      const res = await api("POST", "/api/auth/login", { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
      assert.equal(res.status, 200, "test admin login failed");
      assert.equal(res.body.data.user.role, "admin");
      assert.ok(res.body.data.token);
      return res.body.data.token;
    }

    async function close() {
      if (closed) return;
      closed = true;
      try {
        await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      } finally {
        db.close();
      }
    }
    return { url, db, api, newUser, adminToken, close };
  } catch (error) {
    if (server?.listening) await new Promise(resolve => server.close(resolve));
    db.close();
    throw error;
  }
}
