export class AppError extends Error {
  constructor(status, message, { code, errors } = {}) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}
export const badRequest = (msg = "Bad request", opts) => new AppError(400, msg, opts);
export const unauthorized = (msg = "Please log in to continue.") => new AppError(401, msg);
export const forbidden = (msg = "You do not have permission to do that.") => new AppError(403, msg);
export const notFound = (msg = "Not found") => new AppError(404, msg);
export const conflict = (msg = "Conflict") => new AppError(409, msg);
