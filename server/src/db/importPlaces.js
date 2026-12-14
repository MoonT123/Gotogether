// Nhập file quán do ML xuất ra (spec 004 FR-13, plan D-B3).
//
// Chạy (từ thư mục server/):
//   npm run import:places -- ../ml/data/exports/places-v1-998036697e66.json
//
// "Upsert theo place_key": quán mới → thêm; quán đã có mà khác → cập nhật; giống hệt → bỏ qua.
// Chạy lại bao nhiêu lần cũng không tạo bản trùng (idempotent). Tất cả trong MỘT transaction:
// một bản ghi lỗi thì không ghi gì cả.
// File dữ liệu KHÔNG được commit (dữ liệu scrape, repo công khai).
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import { withTransaction } from "../config/db.js";

// venue của ML → danh mục của app (FR-13).
export const VENUE_CATEGORY = { "café": "Coffee Shops", "bubble tea": "Coffee Shops", restaurant: "Restaurants" };

// Một bản ghi của file xuất (FR-18). zod kiểm tra kiểu và khoảng giá trị trước khi chạm vào DB.
const recordSchema = z.object({
  place_key: z.string().min(1).max(255),
  name: z.string().min(1),
  venue: z.enum(Object.keys(VENUE_CATEGORY)),
  address: z.string(),
  area: z.string().min(1),
  city: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  rating: z.number().min(0).max(5).nullable(),
  review_count: z.number().int().min(0),
  opening_hours: z.string().nullable(),
});

// Các cột so sánh để biết quán "đã thay đổi" hay chưa.
const COLUMNS = ["source_id", "name", "category_id", "city", "area", "address", "opening_hours",
  "seed_rating", "seed_reviews", "lat", "lng"];

function parseRecords(records) {
  if (!Array.isArray(records)) throw new Error("the file must contain a JSON array of places");
  const seen = new Set();
  return records.map((record, i) => {
    const result = recordSchema.safeParse(record);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw new Error(`record ${i} (${record?.place_key ?? "?"}): ${issue.path.join(".")} ${issue.message}`);
    }
    if (seen.has(result.data.place_key)) throw new Error(`duplicate place_key ${result.data.place_key}`);
    seen.add(result.data.place_key);
    return result.data;
  });
}

/** Nhập các bản ghi; trả về số quán thêm / cập nhật / giữ nguyên. */
export function importPlaces(db, records) {
  const places = parseRecords(records); // kiểm tra hết trước, rồi mới ghi

  // KHÔNG tự tạo danh mục: seedIfEmpty của nhóm chỉ chạy khi bảng categories rỗng, nên nếu import
  // tạo danh mục trước thì dữ liệu mẫu (12 quán, 4 date idea) sẽ không bao giờ được seed (T-16).
  const categoryId = (name) => {
    const row = db.prepare("SELECT id FROM categories WHERE name = ?").get(name);
    if (!row) throw new Error(`category "${name}" is missing: seed the database first (npm run seed)`);
    return row.id;
  };
  const find = db.prepare(`SELECT id, ${COLUMNS.join(", ")} FROM places WHERE place_key = ?`);
  // description, price_min, price_max để NULL: ML không có dữ liệu này ("không biết", C4).
  const insert = db.prepare(
    `INSERT INTO places (place_key, ${COLUMNS.join(", ")}) VALUES (?, ${COLUMNS.map(() => "?").join(", ")})`
  );
  const update = db.prepare(
    `UPDATE places SET ${COLUMNS.map((c) => `${c} = ?`).join(", ")},
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
     WHERE id = ?`
  );

  return withTransaction(db, () => {
    const ids = Object.fromEntries(Object.values(VENUE_CATEGORY).map((name) => [name, categoryId(name)]));
    const counts = { inserted: 0, updated: 0, unchanged: 0 };
    for (const p of places) {
      const row = {
        source_id: p.place_key,
        name: p.name,
        category_id: ids[VENUE_CATEGORY[p.venue]],
        city: p.city,
        area: p.area,
        address: p.address,
        opening_hours: p.opening_hours,
        // Quán chưa có rating: 0 điểm, 0 lượt (cột NOT NULL của nhóm). Giới hạn L-B1: view hiện 0.0.
        seed_rating: p.rating ?? 0,
        seed_reviews: p.rating === null ? 0 : p.review_count,
        lat: p.lat,
        lng: p.lng,
      };
      const values = COLUMNS.map((c) => row[c]);
      const existing = find.get(p.place_key);
      if (!existing) {
        insert.run(p.place_key, ...values);
        counts.inserted += 1;
      } else if (COLUMNS.some((c) => existing[c] !== row[c])) {
        update.run(...values, existing.id); // giữ nguyên id → review, yêu thích vẫn đúng quán
        counts.updated += 1;
      } else {
        counts.unchanged += 1;
      }
    }
    return counts;
  });
}

// Chạy như lệnh: node src/db/importPlaces.js <file.json>
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: npm run import:places -- <places.json>");
    process.exit(2);
  }
  // Import config ở đây (không ở đầu file) để module vẫn dùng được trong test mà không đọc .env.
  const { default: config } = await import("../config/env.js");
  const { openDatabase } = await import("../config/db.js");
  const { migrate } = await import("./schema.js");
  const { seedIfEmpty } = await import("./seed.js");
  try {
    const records = JSON.parse(fs.readFileSync(file, "utf8"));
    const db = openDatabase(config.databasePath);
    migrate(db);
    // Giống server.js lúc khởi động: seed dữ liệu mẫu nếu DB còn trống, TRƯỚC khi import (T-16).
    if (seedIfEmpty(db)) console.log("sample data inserted first (empty database)");
    const { inserted, updated, unchanged } = importPlaces(db, records);
    db.close();
    console.log(`inserted ${inserted}, updated ${updated}, unchanged ${unchanged} (${records.length} places in ${file})`);
  } catch (error) {
    console.error(`import failed: ${error.message}`);
    process.exit(1);
  }
}
