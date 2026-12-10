import config from "../config/env.js";
import { AppError } from "../utils/errors.js";
import { logger } from "../utils/logger.js";

// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, _req, res, _next) {
  if (res.headersSent) return;

  if (err instanceof AppError) {
    const body = { success: false, message: err.message };
    if (err.code) body.code = err.code;
    if (err.errors) body.errors = err.errors;
    return res.status(err.status).json(body);
  }

  // Errors raised by express.json()
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Malformed JSON in request body." });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body is too large." });
  }

  logger.error(err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
    ...(config.isProduction ? {} : { detail: err?.message }),
  });
}
