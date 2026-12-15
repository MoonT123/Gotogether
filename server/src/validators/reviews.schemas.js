import { z } from "zod";
import { pagination } from "./common.js";

export const reviewBody = z.object({
  rating: z.coerce
    .number({ invalid_type_error: "Choose a rating from 1 to 5." })
    .int("Choose a rating from 1 to 5.")
    .min(1, "Choose a rating from 1 to 5.")
    .max(5, "Choose a rating from 1 to 5."),
  comment: z
    .string({ required_error: "Write a few words before posting.", invalid_type_error: "Write a few words before posting." })
    .trim()
    .min(1, "Write a few words before posting.")
    .max(500, "Your comment must be at most 500 characters."),
});

export const listReviewsQuery = z.object({ ...pagination });
