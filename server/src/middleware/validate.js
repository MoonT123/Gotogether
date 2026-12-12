import { AppError } from "../utils/errors.js";

export const validate = (schemas) => (req, _res, next) => {
  const valid = {};
  for (const key of ["params", "query", "body"]) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key] ?? {});
    if (!result.success) {
      const errors = result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
      return next(new AppError(400, errors[0]?.message || "Invalid request.", { code: "VALIDATION_ERROR", errors }));
    }
    valid[key] = result.data;
  }
  req.valid = valid;
  next();
};
