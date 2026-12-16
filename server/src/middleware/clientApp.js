import express from "express";
import helmet from "helmet";

// Các trang cần nhiều quyền hơn API (API giữ default-src 'none'), nên có bộ header riêng.
const pageHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://accounts.google.com/gsi/client"],
      // React và SDK bản đồ đặt style trực tiếp lên phần tử.
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://accounts.google.com/gsi/style"],
      fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:", "https:"],
      connectSrc: ["'self'", "https://maps.vietmap.vn", "https://*.vietmap.vn", "https://accounts.google.com/gsi/"],
      workerSrc: ["'self'", "blob:"], // SDK bản đồ chạy worker từ blob
      frameSrc: ["https://accounts.google.com/gsi/"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  // Cửa sổ đăng nhập Google cần gửi kết quả về trang đã mở nó.
  crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  // Gửi tên miền (không gửi đường dẫn): Google và key bản đồ giới hạn theo domain đều cần.
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  xFrameOptions: { action: "deny" },
});

/** Phục vụ client đã build (client/dist). App dùng hash route nên chỉ có một trang là "/". */
export function createClientApp(dist) {
  const files = express.static(dist, {
    dotfiles: "ignore",
    setHeaders(res, file) {
      // File trong assets/ có mã băm trong tên: đổi nội dung là đổi tên, nên giữ lâu được.
      const hashed = /[\\/]assets[\\/][^\\/]+-[\w-]{6,8}\.\w+$/.test(file);
      res.setHeader("Cache-Control", hashed ? "public, max-age=31536000, immutable" : "no-cache");
    },
  });
  return (req, res, next) => {
    if (req.path === "/api" || req.path.startsWith("/api/")) return next();
    return pageHeaders(req, res, (error) => (error ? next(error) : files(req, res, next)));
  };
}
