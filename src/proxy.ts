import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { APP_HOME, SIGN_IN_PATH } from "@/features/auth/paths";

/**
 * Fast first check only: a cookie's presence, not its validity. Every page and Server
 * Function verifies the session against the database itself.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  // Server Functions are POSTs to the page they are on; they redirect to sign in themselves.
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const signIn = new URL(SIGN_IN_PATH, request.url);
  if (pathname !== APP_HOME) signIn.searchParams.set("next", pathname + search);
  return NextResponse.redirect(signIn);
}

export const config = {
  matcher: ["/app/:path*"],
};
