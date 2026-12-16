import express from "express";
import cors from "cors";
import config from "./config/env.js";
import { createContainer } from "./container.js";
import { createAuthMiddleware } from "./middleware/auth.js";
import { securityHeaders, corsOptions } from "./middleware/security.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { createRateLimiter } from "./middleware/rateLimit.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";
import { createApiRouter } from "./routes/index.js";
import { createClientApp } from "./middleware/clientApp.js";

/** Builds the Express app. `db` is an opened + migrated database; `fetchImpl` can be injected for tests. */
export function createApp({ db, fetchImpl, clientDist } = {}) {
  const { repos, services } = createContainer({ db, config, fetchImpl });
  const auth = createAuthMiddleware({ users: repos.users, config });
  const limiters = {
    global: createRateLimiter({ windowMs: 60_000, max: config.rateLimit.globalMax, enabled: config.rateLimit.enabled }),
    auth: createRateLimiter({
      windowMs: 15 * 60_000,
      max: config.rateLimit.authMax,
      enabled: config.rateLimit.enabled,
      message: "Too many attempts. Please wait a few minutes and try again.",
    }),
    directions: createRateLimiter({
      windowMs: 60_000,
      max: config.rateLimit.directionsMax,
      enabled: config.rateLimit.enabled,
      message: "Too many direction requests. Please wait a minute and try again.",
    }),
  };

  const app = express();
  app.disable("x-powered-by");
  if (config.trustProxy) app.set("trust proxy", config.trustProxy);

  // Trước securityHeaders: trang web có header riêng. Không tìm thấy file thì đi tiếp tới 404 bên dưới.
  if (clientDist) app.use(createClientApp(clientDist));

  app.use(securityHeaders);
  app.use(cors(corsOptions(config.clientUrls)));
  if (config.logRequests) app.use(requestLogger);
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    db.prepare("SELECT 1").get();
    res.json({ success: true, message: "GoTogether backend is running ♡" });
  });

  app.use("/api", limiters.global, createApiRouter({ db, services, auth, limiters }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
