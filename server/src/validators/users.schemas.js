import { z } from "zod";
import { blank, text } from "./common.js";
import { email, password, dateOfBirth, gender } from "./auth.schemas.js";

const MAX_AVATAR_CHARS = 400_000;
const MAGIC = { "image/png": "iVBORw0KGgo", "image/jpeg": "/9j/", "image/jpg": "/9j/", "image/webp": "UklGR" };

const avatar = z
  .string()
  .max(MAX_AVATAR_CHARS, "The profile photo is too large. Use an image under 300 KB.")
  .superRefine((value, ctx) => {
    const m = /^data:(image\/(?:png|jpe?g|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
    if (!m || !m[2].startsWith(MAGIC[m[1]])) {
      ctx.addIssue({ code: "custom", message: "The profile photo must be a PNG, JPEG or WebP image (data URL)." });
    }
  });

export const updateProfileBody = z
  .object({
    name: text("Full name", { max: 80 }).optional(),
    email: email.optional(),
  
    avatar: avatar.nullable().optional(),
    dateOfBirth: blank(dateOfBirth.nullable().optional()),
    gender: blank(gender.nullable().optional()),
   
    currentPassword: z.string().max(128).optional(),
  })
  .refine(({ currentPassword: _ignored, ...fields }) => Object.values(fields).some((v) => v !== undefined), {
    message: "Send at least one field to update.",
  });

export const changePasswordBody = z
  .object({
    currentPassword: z.string().max(128).optional(),
    newPassword: password,
    confirmNewPassword: z.string().optional(),
  })
  .refine((d) => d.confirmNewPassword === undefined || d.confirmNewPassword === d.newPassword, {
    path: ["confirmNewPassword"],
    message: "The new passwords do not match.",
  });
