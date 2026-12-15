// Acceptance test: AC-5 (log không lộ key và vị trí) và AC-15 (10 lượt/phút). ĐÃ KHOÁ.
// Chạy ở chế độ development với log và rate limit BẬT, vì chế độ test tắt cả hai.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

const KEY = "fake-services-key-456";
Object.assign(process.env, {
  NODE_ENV: "development", JWT_SECRET: "test-only-secret-0d61459a1dcd42a18cc41b65e993",
  DATABASE_PATH: ":memory:", LOG_REQUESTS: "true", RATE_LIMIT_ENABLED: "true", RATE_LIMIT_GLOBAL_MAX: "300",
  VIETMAP_SERVICES_KEY: KEY, VIETMAP_TIMEOUT_MS: "100", ML_API_URL: "http://127.0.0.1:8000",
});
const { createApp } = await import("../src/app.js");
const { openDatabase } = await import("../src/config/db.js");
const { migrate } = await import("../src/db/schema.js");
const { seedIfEmpty } = await import("../src/db/seed.js");

const db = openDatabase(":memory:");
migrate(db);
seedIfEmpty(db);
const { id } = db.prepare("SELECT id FROM places LIMIT 1").get();
db.prepare("UPDATE places SET lat = 10.78, lng = 106.70 WHERE id = ?").run(id);

let handler;
let calls = 0;
const fetchImpl = async (url) => { calls += 1; return handler(String(url)); };

const lines = [];
const original = {};
for (const level of ["log", "info", "warn", "error"]) {
  original[level] = console[level];
  console[level] = (...args) => lines.push(args.map((a) => (a instanceof Error ? `${a.stack} ${a.cause}` : String(a))).join(" "));
}
const start = async () => {
  const server = createApp({ db, fetchImpl }).listen(0, "127.0.0.1");
  await once(server, "listening");
  return { server, base: `http://127.0.0.1:${server.address().port}/api` };
};
const stop = (server) => new Promise((resolve) => server.close(resolve));
after(() => { Object.assign(console, original); db.close(); });

const route = { code: "OK", paths: [{ distance: 1000, time: 60_000, instructions: [],
  points: { type: "LineString", coordinates: [[106.7, 10.77], [106.7, 10.78]] } }] };

test("AC-5: neither the log nor the response contains the key or the user's position", async () => {
  const { server, base } = await start();
  try {
    const LAT = "10.772512";
    const LNG = "106.698134";
    const answers = [
      () => Response.json(route),
      (url) => { throw new TypeError(`cannot fetch ${url}`); },
      (url) => new Response(`quota for ${url}`, { status: 423 }),
    ];
    let text = "";
    for (const answer of answers) {
      handler = answer;
      text += await (await fetch(`${base}/places/${id}/route?from=${LAT},${LNG}`)).text();
    }
    // Tên tham số viết dạng %66rom vẫn là "from" với Express, nên cũng phải được che.
    text += await (await fetch(`${base}/places/${id}/route?%66rom=${LAT}%2C${LNG}`)).text();
    text += await (await fetch(`${base}/recommendations?lat=${LAT}&lng=${LNG}`)).text();

    const log = lines.join("\n");
    assert.match(log, new RegExp(`GET /api/places/${id}/route\\S* 200`)); // log vẫn hoạt động
    assert.match(log, /GET \/api\/recommendations/);
    for (const secret of [KEY, LAT, LNG]) {
      assert.ok(!log.includes(secret), `log contains ${secret}`);
      assert.ok(!text.includes(secret), `response contains ${secret}`);
    }
  } finally {
    await stop(server);
  }
});

test("AC-15: the 11th route request in a minute answers 429 without calling Vietmap", async () => {
  const { server, base } = await start();
  try {
    handler = () => Response.json(route);
    calls = 0;
    for (let i = 0; i < 10; i += 1) {
      assert.equal((await fetch(`${base}/places/${id}/route?from=10.77,106.70`)).status, 200);
    }
    const res = await fetch(`${base}/places/${id}/route?from=10.77,106.70`);
    assert.equal(res.status, 429);
    assert.equal((await res.json()).success, false);
    assert.equal(calls, 10);
    assert.equal((await fetch(`${base}/places/${id}`)).status, 200); // route khác không bị chặn
  } finally {
    await stop(server);
  }
});
