export const SIGN_IN_PATH = "/sign-in";
export const SIGN_UP_PATH = "/sign-up";
export const FORGOT_PASSWORD_PATH = "/forgot-password";
/** Where an account without a username picks one before entering the app. */
export const WELCOME_PATH = "/welcome";
export const APP_HOME = "/app/grid";

/** Only same-site paths inside the app are followed after sign-in. */
export function resolveNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/app") || next.startsWith("//") || next.includes("\\"))
    return APP_HOME;
  const boundary = next.charAt(4);
  return boundary === "" || boundary === "/" || boundary === "?" ? next : APP_HOME;
}

/** Carries the page to return to across the auth pages, leaving it out when it is the default. */
export function withNextPath(path: string, nextPath: string): string {
  return nextPath === APP_HOME ? path : `${path}?next=${encodeURIComponent(nextPath)}`;
}
