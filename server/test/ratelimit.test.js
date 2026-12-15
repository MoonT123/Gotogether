<<<<<<< HEAD
export function createRateLimiter({ windowMs, max, message = "Too many requests. Please try again later.", enabled = true }) {
  if (!enabled) return (_req, _res, next) => next();
  const hits = new Map();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
  }, windowMs);
  timer.unref();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, max - entry.count)));
    if (entry.count > max) {
      res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ success: false, message });
    }
    next();
  };
}
=======
import assert from "node:assert/strict";
import { createRateLimiter } from "../src/middleware/rateLimit.js";

function request(limiter, ip = "192.0.2.1") {
  const headers = new Map();
  let status = null, body = null, nextCalls = 0;
  const res = {
    setHeader: (name, value) => headers.set(name.toLowerCase(), String(value)),
    status: code => { status = code; return res; },
    json: value => { body = value; return res; },
  };
  limiter({ ip }, res, () => { nextCalls += 1; });
  return { headers, status, body, nextCalls };
}

test("rate limiter allows the quota and rejects subsequent requests with 429", () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2, message: "Slow down" });
  const first = request(limiter);
  assert.equal(first.nextCalls, 1);
  assert.equal(first.headers.get("ratelimit-limit"), "2");
  assert.equal(first.headers.get("ratelimit-remaining"), "1");
  const second = request(limiter);
  assert.equal(second.nextCalls, 1);
  assert.equal(second.headers.get("ratelimit-remaining"), "0");
  const third = request(limiter);
  assert.equal(third.nextCalls, 0);
  assert.equal(third.status, 429);
  assert.deepEqual(third.body, { success: false, message: "Slow down" });
  assert.ok(Number(third.headers.get("retry-after")) > 0);
});

test("rate limiter keeps independent quotas for separate clients", () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 1 });
  assert.equal(request(limiter, "192.0.2.1").nextCalls, 1);
  assert.equal(request(limiter, "192.0.2.1").status, 429);
  assert.equal(request(limiter, "192.0.2.2").nextCalls, 1);
});

test("disabled rate limiter passes requests through", () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 1, enabled: false });
  for (let i = 0; i < 3; i++) {
    const result = request(limiter);
    assert.equal(result.nextCalls, 1);
    assert.equal(result.status, null);
  }
});
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
