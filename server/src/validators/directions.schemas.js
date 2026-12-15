import { z } from "zod";

const MESSAGE = "from must be \"lat,lng\", for example 10.7725,106.6981.";
const NUMBER = /^-?\d+(\.\d+)?$/;

// "10.7725,106.6981" → { lat, lng }. Regex chặn trước các giá trị Number() vẫn nhận, như "" (0) hay "1e3".
export const routeQuery = z.object({
  from: z.string({ error: MESSAGE }).transform((value, ctx) => {
    const parts = value.split(",").map((p) => p.trim());
    const [lat, lng] = parts.map(Number);
    if (parts.length !== 2 || !parts.every((p) => NUMBER.test(p)) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      ctx.addIssue({ code: "custom", message: MESSAGE });
      return z.NEVER;
    }
    return { lat, lng };
  }),
});
