export const RECOVERY_REASON =
  "Add your email if you want your account to be recoverable. We'll send a code to confirm it's yours.";

export type AuthClientError = { code?: string; message?: string; status: number };

const OFFLINE = "Something went wrong. Check your connection and try again.";

const BY_CODE: Record<string, string> = {
  INVALID_USERNAME_OR_PASSWORD: "Username or password is incorrect.",
  INVALID_EMAIL_OR_PASSWORD: "Email or password is incorrect.",
  USERNAME_IS_ALREADY_TAKEN: "That username is taken. Try another.",
  USERNAME_TOO_SHORT: "That username is too short.",
  USERNAME_TOO_LONG: "That username is too long.",
  INVALID_USERNAME: "That username can't be used. Try letters, numbers, _ and .",
  INVALID_OTP: "That code isn't right. Check it and try again.",
  OTP_EXPIRED: "That code has expired. Send a new one.",
  TOO_MANY_ATTEMPTS: "Too many wrong tries. Send a new code.",
  PASSWORD_TOO_SHORT: "That password is too short.",
  PASSWORD_TOO_LONG: "That password is too long.",
};

/** Only errors we recognise are put into words; anything else gets the caller's fallback. */
export function describeAuthError(error: AuthClientError, fallback: string): string {
  if (error.status === 0) return OFFLINE;
  if (error.status === 429) return "Too many attempts. Wait a minute and try again.";
  const known = error.code ? BY_CODE[error.code] : undefined;
  if (known) return known;
  if (error.message === "Email already in use") return "That email is already on another account.";
  return fallback;
}

/** Network failures throw instead of resolving with an error; this folds them into one shape. */
export async function settle<T extends { error: AuthClientError | null }>(
  request: Promise<T>,
): Promise<T | { data: null; error: AuthClientError }> {
  try {
    return await request;
  } catch {
    return { data: null, error: { status: 0 } };
  }
}

const OAUTH_ERRORS: Record<string, string> = {
  account_not_linked:
    "That Google email belongs to an account that hasn't verified it yet. Sign in with your username, then verify your email in Settings.",
  access_denied: "Google sign-in was cancelled.",
};

export function describeOAuthError(code: string): string {
  return OAUTH_ERRORS[code] ?? "Google sign-in didn't go through. Try again.";
}
