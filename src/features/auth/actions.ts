"use server";

import { cookies, headers } from "next/headers";
import { redirect, RedirectType } from "next/navigation";
import { after } from "next/server";
import { getAuth } from "@/features/auth/auth";
import { SIGN_IN_PATH } from "@/features/auth/paths";

/**
 * Signs out in one round trip: the cookies are cleared in this response, which also carries the
 * sign-in page, and the session is revoked in the database once the response has gone.
 *
 * Better Auth's own sign-out reads the session, deletes it and looks up the user's accounts for
 * a provider to log out of, one query after another, before it clears anything. The session is
 * not checked here for the same reason: that would be another query, and a request without a
 * valid session has nothing to revoke. Better Auth still verifies the token before deleting it.
 */
export async function signOut(): Promise<never> {
  const auth = getAuth();
  const requestHeaders = new Headers(await headers());
  const { authCookies } = await auth.$context;
  const cookieStore = await cookies();
  for (const { name, attributes } of [
    authCookies.sessionToken,
    authCookies.sessionData,
    authCookies.dontRememberToken,
  ]) {
    cookieStore.set(name, "", {
      path: attributes.path,
      domain: attributes.domain,
      secure: attributes.secure,
      httpOnly: attributes.httpOnly,
      maxAge: 0,
    });
  }
  after(() => auth.api.signOut({ headers: requestHeaders }));
  redirect(SIGN_IN_PATH, RedirectType.replace);
}
