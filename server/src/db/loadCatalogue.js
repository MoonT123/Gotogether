import { importCatalogue } from "./importCatalogue.js";

/**
 * Nạp danh sách quán lúc khởi động, CHỈ khi database chưa có quán nào từ catalogue.
 * Nếu lần khởi động nào cũng nạp, những gì admin đã sửa bị trả về như cũ và quán đã xoá hiện lại.
 * Muốn cập nhật theo catalogue mới: npm run import:catalogue -- <file.csv>
 */
export function loadCatalogueIfEmpty(db, csvPath) {
  if (db.prepare("SELECT 1 FROM places WHERE place_key IS NOT NULL LIMIT 1").get()) return null;
  return importCatalogue(db, csvPath);
}
