import { z } from "zod";
import { blank } from "./common.js";

export const listFavoritesQuery = z.object({
  limit: blank(z.coerce.number().int().min(1).max(100).optional()),
});
