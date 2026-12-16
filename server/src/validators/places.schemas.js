import { z } from "zod";
import { blank, pagination, text } from "./common.js";

// "category=Cinemas,Restaurants" and "category=Cinemas&category=Restaurants" both work.
const list = z.preprocess(
  (v) => (v === undefined ? [] : (Array.isArray(v) ? v : [v]).flatMap((s) => String(s).split(",")).map((s) => s.trim()).filter(Boolean)),
  z.array(z.string().max(60)).max(10)
);

export const listPlacesQuery = z.object({
  q: blank(z.string().trim().max(100).optional()),
  city: blank(z.string().trim().max(80).optional()),
  category: list,
  price: blank(z.enum(["low", "mid", "high"]).optional()),
  minRating: blank(z.coerce.number().min(0).max(5).optional()),
  sort: blank(z.enum(["popular", "rating", "price_asc", "price_desc", "newest"]).default("popular")),
  ...pagination,
});

export const featuredQuery = z.object({
  limit: blank(z.coerce.number().int().min(1).max(20).default(4)),
});

export const lovedQuery = z.object({
  limit: blank(z.coerce.number().int().min(1).max(20).default(4)),
});

const money = (label) =>
  z.number({ error: (issue) => issue.input === undefined ? `${label} is required.` : `${label} must be a number.` })
    .int(`${label} must be a whole number of VND.`)
    .min(0, `${label} cannot be negative.`)
    .max(100_000_000, `${label} is too large.`);

const placeShape = z.object({
  name: text("Name", { max: 120 }),
  category: text("Category", { max: 60 }),
  city: text("City", { max: 80 }),
  area: text("Area", { max: 80 }),
  address: text("Address", { max: 200 }),
  description: text("Description", { max: 1000 }),
  openingHours: text("Opening hours", { max: 60 }),
  priceMin: money("priceMin"),
  priceMax: money("priceMax"),
  // Không bắt buộc. Có toạ độ thì trang của quán mới có bản đồ và chỉ đường.
  lat: z.number("lat must be a number.").min(-90, "lat must be between -90 and 90.").max(90, "lat must be between -90 and 90.").optional(),
  lng: z.number("lng must be a number.").min(-180, "lng must be between -180 and 180.").max(180, "lng must be between -180 and 180.").optional(),
});

const priceOrder = {
  path: ["priceMax"],
  message: "priceMax must be greater than or equal to priceMin.",
};

export const createPlaceBody = placeShape
  .refine((d) => d.priceMax >= d.priceMin, priceOrder)
  .refine((d) => (d.lat === undefined) === (d.lng === undefined), { path: ["lat"], message: "lat and lng must be set together." });

export const updatePlaceBody = placeShape
  .partial()
  .refine((d) => Object.values(d).some((v) => v !== undefined), { message: "Send at least one field to update." })
  .refine((d) => d.priceMin === undefined || d.priceMax === undefined || d.priceMax >= d.priceMin, priceOrder);
