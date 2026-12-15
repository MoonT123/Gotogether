import { logger } from "../utils/logger.js";

// Vị trí người dùng là dữ liệu riêng tư, không được ghi vào log.
const PRIVATE_PARAMS = new Set(["from", "lat", "lng"]);

function withoutPosition(url) {
  const start = url.indexOf("?");
  if (start < 0) return url;
  // So sánh tên sau khi giải mã như Express: "%66rom" và "from[]" cũng là "from".
  const params = new URLSearchParams(url.slice(start + 1));
  const names = [...params.keys()].filter((name) => PRIVATE_PARAMS.has(name.replace(/\[.*$/, "").toLowerCase()));
  if (!names.length) return url;
  for (const name of names) params.set(name, "hidden");
  return `${url.slice(0, start)}?${params}`;
}

export function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info(`${req.method} ${withoutPosition(req.originalUrl)} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });
  next();
}
