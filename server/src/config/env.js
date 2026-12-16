// Đọc .env trong thư mục đang chạy (các lệnh npm luôn chạy trong server/). Không dùng đường dẫn cố định:
// test chế độ production chạy ở thư mục rỗng để không lẫn file .env thật của máy.
import "dotenv/config";

const env = process.env;

const nodeEnv = (env.NODE_ENV || "").trim().toLowerCase();
const isTest = nodeEnv === "test";
const isDevelopment = nodeEnv === "development";
const isProduction = !isTest && !isDevelopment;

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
};
const toList = (value, fallback) =>
  value ? value.split(",").map((s) => s.trim()).filter(Boolean) : fallback;
const toBool = (value, fallback) =>
  value === undefined ? fallback : ["1", "true", "yes"].includes(String(value).toLowerCase());

const KNOWN_WEAK_SECRETS = new Set(["dev-only-secret-change-me", "change-me-to-a-long-random-string"]);
const MIN_SECRET_LENGTH = 32;

let jwtSecret = env.JWT_SECRET;
if (isProduction) {
  const mode = nodeEnv ? `NODE_ENV=${nodeEnv}` : "NODE_ENV is not set";
  const hint = `Set NODE_ENV=development for local work, or set a strong JWT_SECRET. Generate one with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`;
  if (!jwtSecret) throw new Error(`JWT_SECRET must be set (${mode}, which counts as production). ${hint}`);
  if (jwtSecret.length < MIN_SECRET_LENGTH || KNOWN_WEAK_SECRETS.has(jwtSecret)) {
    throw new Error(`JWT_SECRET is too weak: use at least ${MIN_SECRET_LENGTH} random characters and not a placeholder. ${hint}`);
  }
} else if (!jwtSecret) {
  jwtSecret = "dev-only-secret-change-me";
  if (!isTest) console.warn("[config] JWT_SECRET is not set; using an insecure development secret.");
}

const config = Object.freeze({
  env: nodeEnv || "production",
  isProduction,
  isTest,
  port: toInt(env.PORT, 5000),

  // Thư mục client đã build (vd client/dist). Để trống khi chạy dev: Vite phục vụ giao diện.
  clientDist: (env.CLIENT_DIST || "").trim(),
  clientUrls: toList(env.CLIENT_URL, ["http://localhost:5173"]),
  trustProxy: env.TRUST_PROXY ? toInt(env.TRUST_PROXY, 1) : 0,
  databasePath: env.DATABASE_PATH || "database/gotogether.sqlite",
  jwtSecret,
  jwtExpiresDays: toInt(env.JWT_EXPIRES_DAYS, 7),
  resetTokenMinutes: toInt(env.RESET_TOKEN_MINUTES, 60),
  passwordMinLength: toInt(env.PASSWORD_MIN_LENGTH, 8),
  googleClientId: (env.GOOGLE_CLIENT_ID || "").trim(),
  adminEmail: env.ADMIN_EMAIL || "",
  adminPassword: env.ADMIN_PASSWORD || "",
  rateLimit: {
    enabled: toBool(env.RATE_LIMIT_ENABLED, !isTest),
    globalMax: toInt(env.RATE_LIMIT_GLOBAL_MAX, 300), // per minute per IP
    authMax: toInt(env.RATE_LIMIT_AUTH_MAX, 20), // per 15 minutes per IP
    directionsMax: toInt(env.RATE_LIMIT_DIRECTIONS_MAX, 10), // per minute per IP
  },
  logRequests: toBool(env.LOG_REQUESTS, !isTest),
  // Recommendation service (spec 004). Use 127.0.0.1, not localhost: on Windows localhost tries IPv6 first (~2 s).
  ml: {
    baseUrl: env.ML_API_URL || "http://127.0.0.1:8000",
    timeoutMs: toInt(env.ML_TIMEOUT_MS, 2000),
  },
  // Chỉ đường xe máy. Services key chỉ dùng ở backend, không bao giờ gửi xuống trình duyệt.
  vietmap: {
    servicesKey: (env.VIETMAP_SERVICES_KEY || "").trim(),
    timeoutMs: toInt(env.VIETMAP_TIMEOUT_MS, 5000),
  },
});

export default config;
