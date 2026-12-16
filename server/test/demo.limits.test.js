// AC-10: 50 người đăng ký sau cùng một Wi-Fi (một IP) với cài đặt dùng cho buổi demo.
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.RATE_LIMIT_ENABLED = "true";
process.env.RATE_LIMIT_AUTH_MAX = "200";
process.env.RATE_LIMIT_GLOBAL_MAX = "3000";
const { startServer } = await import("./helpers.js");

test("AC-10: 50 registrations from one IP with the demo settings never answer 429", { timeout: 60_000 }, async () => {
  const t = await startServer();
  try {
    for (let i = 0; i < 50; i++) await t.newUser(`Khách ${i}`); // newUser kiểm tra mã 201
    const res = await t.api("GET", "/api/places?limit=1");
    assert.equal(res.headers.get("ratelimit-limit"), "3000"); // giới hạn đang BẬT, không phải bị tắt
  } finally {
    await t.close();
  }
});
