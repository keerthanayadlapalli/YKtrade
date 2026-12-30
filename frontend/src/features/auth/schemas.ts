import { z } from "zod";

// Same rules as the backend, so mistakes show before a request is sent.
export const loginSchema = z.object({
  login: z.string().trim().min(1, "Enter your username or email"),
  password: z.string().min(1, "Enter your password"),
});

export const signupSchema = z.object({
  username: z.string().trim().min(3, "At least 3 characters"),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "At least 8 characters"),
});

export const phoneSchema = z.object({
  phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, "Use international format, e.g. +919876543210"),
});

export const codeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type SignupValues = z.infer<typeof signupSchema>;
