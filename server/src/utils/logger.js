import config from "../config/env.js";

const quiet = config.isTest;
export const logger = {
  info: (...a) => !quiet && console.log(...a),
  warn: (...a) => !quiet && console.warn(...a),
  error: (...a) => console.error(...a),
};
