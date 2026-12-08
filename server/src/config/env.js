import "dotenv/config";

const env = process.env;
const isProduction = env.NODE_ENV === "production";
const isTest = env.NODE_ENV === "test";

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
};
const toList = (value, fallback) =>
  value ? value.split(",").map((s) => s.trim()).filter(Boolean) : fallback;
const toBool = (value, fallback) =>
  value === undefined ? fallback : ["1", "true", "yes"].includes(String(value).toLowerCase());

let jwtSecret = env.JWT_SECRET;
if (!jwtSecret) {
  if (isProduction) throw new Error("JWT_SECRET must be set when NODE_ENV=production");
  jwtSecret = "dev-only-secret-change-me";
  if (!isTest) console.warn("[config] JWT_SECRET is not set; using an insecure development secret.");
}

const config = Object.freeze({
  env: env.NODE_ENV || "development",
  isProduction,
  isTest,
  port: toInt(env.PORT, 5000),
  // Comma-separated list, e.g. "http://localhost:5173,https://gotogether.example"
  clientUrls: toList(env.CLIENT_URL, ["http://localhost:5173"]),
  trustProxy: env.TRUST_PROXY ? toInt(env.TRUST_PROXY, 1) : 0,
  databasePath: env.DATABASE_PATH || "database/gotogether.sqlite",
  jwtSecret,
  jwtExpiresDays: toInt(env.JWT_EXPIRES_DAYS, 7),
  resetTokenMinutes: toInt(env.RESET_TOKEN_MINUTES, 60),
  passwordMinLength: toInt(env.PASSWORD_MIN_LENGTH, 6),
  googleClientId: env.GOOGLE_CLIENT_ID || "",
  adminEmail: env.ADMIN_EMAIL || "",
  adminPassword: env.ADMIN_PASSWORD || "",
  rateLimit: {
    enabled: toBool(env.RATE_LIMIT_ENABLED, !isTest),
    globalMax: toInt(env.RATE_LIMIT_GLOBAL_MAX, 300), // per minute per IP
    authMax: toInt(env.RATE_LIMIT_AUTH_MAX, 20), // per 15 minutes per IP
  },
  logRequests: toBool(env.LOG_REQUESTS, !isTest),
});

export default config;
