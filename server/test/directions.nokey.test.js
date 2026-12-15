// Acceptance test cho chỉ đường khi chưa cấu hình key: AC-4, AC-10. ĐÃ KHOÁ.
// File riêng vì config chỉ đọc biến môi trường một lần, và node --test chạy mỗi file trong một process.
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.VIETMAP_SERVICES_KEY = "";
const { startMlApp, importPlaces, exportRecord, fakeMl, json } = await import("./support/mlApp.js");

test("AC-4: without a key the route answers 503 and Vietmap is not called", async () => {
  const vietmap = fakeMl(() => json(200, {}));
  const app = await startMlApp({ fetchImpl: vietmap.fetchImpl });
  try {
    importPlaces(app.db, [exportRecord("ChIJ-nokey")]);
    const { id } = app.db.prepare("SELECT id FROM places WHERE place_key = 'ChIJ-nokey'").get();
    const res = await app.api("GET", `/api/places/${id}/route?from=10.7725,106.6981`);
    assert.equal(res.status, 503);
    assert.equal(res.body.code, "DIRECTIONS_UNAVAILABLE");
    assert.equal(vietmap.calls.length, 0);
  } finally {
    await app.close();
  }
});
