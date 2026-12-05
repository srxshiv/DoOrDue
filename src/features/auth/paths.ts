export const SIGN_IN_PATH = "/sign-in";
export const SIGN_UP_PATH = "/sign-up";
export const APP_HOME = "/app/grid";

/** Only same-site paths inside the app are followed after sign-in. */
export function resolveNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/app") || next.startsWith("//") || next.includes("\\"))
    return APP_HOME;
  const boundary = next.charAt(4);
  return boundary === "" || boundary === "/" || boundary === "?" ? next : APP_HOME;
}
