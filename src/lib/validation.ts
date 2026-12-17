import { z } from "zod";

/** Strips spaces/dashes/brackets; returns digits with optional leading +. */
export function normalizePhone(raw: string): string {
  return raw.replace(/[\s().-]/g, "");
}

/** Indian mobile (+91 optional, starts 6-9, 10 digits) or generic international E.164-ish. */
export function isValidPhone(raw: string): boolean {
  const p = normalizePhone(raw);
  if (/^(\+91|91|0)?[6-9]\d{9}$/.test(p)) return true;
  return /^\+[1-9]\d{9,14}$/.test(p);
}

/** Format used for storage so the DB check constraint (10-16 chars of digits/space/+()-) always passes. */
export function formatPhoneForStorage(raw: string): string {
  const p = normalizePhone(raw);
  if (/^[6-9]\d{9}$/.test(p)) return `+91 ${p.slice(0, 5)} ${p.slice(5)}`;
  if (/^(91|0)[6-9]\d{9}$/.test(p)) {
    const d = p.slice(-10);
    return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  }
  if (/^\+91[6-9]\d{9}$/.test(p)) return `+91 ${p.slice(3, 8)} ${p.slice(8)}`;
  return p;
}

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Enter your email")
  .max(254, "That email is too long")
  .email("Enter a valid email like you@example.com");

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Enter your mobile number")
  .refine(isValidPhone, "Enter a valid 10-digit mobile number");

export const passwordRules = {
  minLength: 8,
} as const;

export const newPasswordSchema = z
  .string()
  .min(passwordRules.minLength, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Include at least one letter and one number");

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(100, "That name is too long"),
  email: emailSchema,
  phone: phoneSchema,
  password: newPasswordSchema,
  accountType: z.enum(["customer", "provider"]),
});

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Too short" | "Weak" | "Fair" | "Good" | "Strong";
}

export function passwordStrength(pw: string): PasswordStrength {
  if (pw.length < passwordRules.minLength) return { score: pw.length ? 1 : 0, label: "Too short" };
  let score = 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;
  const s = Math.min(score, 4) as 1 | 2 | 3 | 4;
  return { score: s, label: (["Weak", "Fair", "Good", "Strong"] as const)[s - 1]! };
}

/** Only allow same-origin relative paths as post-login destinations (prevents open redirects). */
export function safeRedirectPath(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return undefined;
  return value;
}
