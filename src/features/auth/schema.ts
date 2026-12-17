import { z } from "zod";
import { isPlaceholderEmail } from "@/features/auth/placeholder-email";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 20;
export const CODE_LENGTH = 6;

const USERNAME_CHARACTERS = /^[a-zA-Z0-9_.]+$/;

/** Letters, numbers, underscores and dots, with no dot at either end or two in a row. */
export function isValidUsername(value: string): boolean {
  return (
    value.length >= USERNAME_MIN_LENGTH &&
    value.length <= USERNAME_MAX_LENGTH &&
    USERNAME_CHARACTERS.test(value) &&
    !value.startsWith(".") &&
    !value.endsWith(".") &&
    !value.includes("..")
  );
}

export const usernameSchema = z
  .string()
  .trim()
  .min(USERNAME_MIN_LENGTH, `At least ${USERNAME_MIN_LENGTH} characters`)
  .max(USERNAME_MAX_LENGTH, `At most ${USERNAME_MAX_LENGTH} characters`)
  .regex(USERNAME_CHARACTERS, "Use letters, numbers, _ and . only")
  .refine(isValidUsername, "A dot can't start, end or repeat");

export const emailSchema = z
  .string()
  .trim()
  .pipe(z.email("Enter a valid email").max(254, "That email is too long"))
  .refine((email) => !isPlaceholderEmail(email), "Enter a valid email");

const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `At least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH, "That password is too long");

const passwordsMatch = {
  path: ["confirmPassword"],
  message: "Passwords do not match",
};

export const codeSchema = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${CODE_LENGTH}}$`), `Enter the ${CODE_LENGTH}-digit code`);

export const signInSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email").max(254, "That is too long"),
  password: z.string().min(1, "Enter your password").max(PASSWORD_MAX_LENGTH),
});

export const signUpSchema = z
  .object({
    username: usernameSchema,
    email: z.union([z.literal(""), emailSchema], {
      error: "Enter a valid email, or leave it empty",
    }),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine((input) => input.password === input.confirmPassword, passwordsMatch);

export const resetPasswordSchema = z
  .object({
    code: codeSchema,
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine((input) => input.password === input.confirmPassword, passwordsMatch);

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

/** An identifier with an @ is an email; anything else is a username. */
export function isEmailIdentifier(identifier: string): boolean {
  return identifier.includes("@");
}

/** Out of 4: one point each for 8+ characters, 12+, letters with digits, and a symbol or mixed case. */
export function scorePassword(password: string): 0 | 1 | 2 | 3 | 4 {
  if (password.length < PASSWORD_MIN_LENGTH) return 0;
  let score = 1;
  if (password.length >= 12) score += 1;
  if (/[a-zA-Z]/.test(password) && /\d/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password) || (/[a-z]/.test(password) && /[A-Z]/.test(password)))
    score += 1;
  return score as 1 | 2 | 3 | 4;
}

/** A first guess at a username for an account that has none, from its email or name. */
export function suggestUsername(name: string, email: string | null): string {
  const sources = [email?.split("@")[0] ?? "", name.trim().replace(/\s+/g, ".")];
  for (const source of sources) {
    const candidate = source
      .normalize("NFKD")
      .replace(/\p{Mn}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, "")
      .replace(/\.{2,}/g, ".")
      .replace(/^\.+/, "")
      .slice(0, USERNAME_MAX_LENGTH)
      .replace(/\.+$/, "");
    if (isValidUsername(candidate)) return candidate;
  }
  return "";
}
