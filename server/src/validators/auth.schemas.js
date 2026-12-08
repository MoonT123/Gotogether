import { z } from "zod";
import config from "../config/env.js";
import { blank, text } from "./common.js";

export const GENDERS = ["Prefer not to say", "Female", "Male", "Other"];

export const email = z
  .string({ required_error: "Enter an email like you@example.com.", invalid_type_error: "Enter an email like you@example.com." })
  .trim()
  .toLowerCase()
  .max(254, "That email is too long.")
  .email("Enter an email like you@example.com.");

export const password = z
  .string({ required_error: "Enter a password.", invalid_type_error: "Enter a password." })
  .min(config.passwordMinLength, `Use at least ${config.passwordMinLength} characters for the password.`)
  .max(128, "The password must be at most 128 characters.");

export const dateOfBirth = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date format YYYY-MM-DD.")
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
  }, "That date does not exist.")
  .refine((s) => s <= new Date().toISOString().slice(0, 10), "Date of birth cannot be in the future.")
  .refine((s) => s >= "1900-01-01", "Date of birth is too far in the past.");

export const gender = z.enum(GENDERS, { errorMap: () => ({ message: `Gender must be one of: ${GENDERS.join(", ")}.` }) });

export const registerBody = z
  .object({
    name: text("Full name", { max: 80 }),
    email,
    password,
    confirmPassword: z.string().optional(),
    dateOfBirth: blank(dateOfBirth.optional()),
    gender: blank(gender.optional()),
  })
  .refine((d) => d.confirmPassword === undefined || d.confirmPassword === d.password, {
    path: ["confirmPassword"],
    message: "The two passwords do not match.",
  });

export const loginBody = z.object({
  email,
  password: z.string({ required_error: "Enter your password." }).min(1, "Enter your password.").max(128),
});

export const googleBody = z.object({
  idToken: z.string({ required_error: "idToken is required." }).min(10, "idToken is required.").max(4096),
});

export const forgotBody = z.object({ email });

export const resetBody = z
  .object({
    token: z.string({ required_error: "The reset token is required." }).min(10, "The reset token is required.").max(200),
    newPassword: password,
    confirmNewPassword: z.string().optional(),
  })
  .refine((d) => d.confirmNewPassword === undefined || d.confirmNewPassword === d.newPassword, {
    path: ["confirmNewPassword"],
    message: "The new passwords do not match.",
  });
