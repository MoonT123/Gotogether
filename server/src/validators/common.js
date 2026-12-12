import { z } from "zod";

/** Treats "" as "not provided" (HTML forms and the prototype send empty strings for "Any"). */
export const blank = (schema) => z.preprocess((v) => (v === "" ? undefined : v), schema);

const positiveInt = (label) =>
  z.coerce.number({ error: (issue) => issue.input !== undefined ? `${label} must be a positive whole number.` : undefined })
    .int(`${label} must be a positive whole number.`)
    .positive(`${label} must be a positive whole number.`);

export const idParams = z.object({ id: positiveInt("id") });
export const placeIdParams = z.object({ placeId: positiveInt("placeId") });

export const pagination = {
  page: blank(z.coerce.number().int().min(1).default(1)),
  limit: blank(z.coerce.number().int().min(1).max(100).default(50)),
};

export const text = (label, { min = 1, max = 200 } = {}) =>
  z.string({ error: (issue) => issue.input === undefined ? `${label} is required.` : `${label} must be text.` })
    .trim()
    .min(min, `${label} is required.`)
    .max(max, `${label} must be at most ${max} characters.`);
