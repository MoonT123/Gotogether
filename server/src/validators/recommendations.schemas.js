// Kiểm tra query của route gợi ý (spec 004 FR-14, C16): cùng giới hạn với ML API, nên dữ liệu sai
// bị chặn ở backend (400) và ML API không bị gọi vô ích.
import { z } from "zod";

// "" hoặc không có → undefined (để default/required hoạt động); còn lại đổi sang số.
// Number("abc") = NaN, và z.number() từ chối NaN → 400 "must be a number".
const number = (label) =>
  z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : Number(v)),
    z.number({ error: (issue) => issue.input === undefined ? `${label} is required.` : `${label} must be a number.` })
  );

const radius = number("radius_km").pipe(
  z.number().gt(0, "radius_km must be greater than 0.").max(20, "radius_km must be at most 20.")
);
const k = number("k").pipe(
  z.number().int("k must be a whole number.").min(1, "k must be at least 1.").max(50, "k must be at most 50.")
);

export const recommendationsQuery = z.object({
  lat: number("lat").pipe(z.number().min(-90, "lat must be between -90 and 90.").max(90, "lat must be between -90 and 90.")),
  lng: number("lng").pipe(z.number().min(-180, "lng must be between -180 and 180.").max(180, "lng must be between -180 and 180.")),
  radius_km: radius.optional().transform((v) => v ?? 3),
  k: k.optional().transform((v) => v ?? 10),
  // "chay,lẩu" → ["chay", "lẩu"]
  preferences: z
    .string()
    .max(5000)
    .optional()
    .transform((s) => (s ? s.split(",").map((t) => t.trim()).filter(Boolean) : []))
    .pipe(z.array(z.string().max(100, "each preference must be at most 100 characters.")).max(50, "at most 50 preferences.")),
  venue: z.string().trim().min(1).max(100, "venue must be at most 100 characters.").optional(),
});

export const similarQuery = z.object({
  k: k.optional().transform((v) => v ?? 10),
  radius_km: radius.optional(),
});
