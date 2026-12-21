import "server-only";
import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "@/features/auth/auth";
import { SIGN_IN_PATH, WELCOME_PATH } from "@/features/auth/paths";
import { isPlaceholderEmail } from "@/features/auth/placeholder-email";

export type CurrentUser = {
  id: string;
  name: string;
  /** As the user typed it. Null until a Google or older account picks one. */
  username: string | null;
  /** Null when the account has no real address yet. */
  email: string | null;
  emailVerified: boolean;
  image: string | null;
  timezone: string | null;
  weekStartsOn: 0 | 1;
};

/** The signed-in user, verified against the database. Deduplicated within one request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Only a real request gets past this line. Prerendering stops here, before getAuth() would
  // demand secrets the build does not have. So does the render behind a link's prefetch, which
  // has the visitor's cookies too: without this, every link on screen would look up the session
  // and run its page's queries, only to throw the answers away.
  await io();
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { id, name, email, emailVerified, image, timezone, weekStartsOn } = session.user;
  const { username, displayUsername } = session.user;
  const hasEmail = !isPlaceholderEmail(email);
  return {
    id,
    name,
    username: username ? displayUsername || username : null,
    email: hasEmail ? email : null,
    emailVerified: hasEmail && emailVerified,
    image: image ?? null,
    timezone: timezone ?? null,
    weekStartsOn: weekStartsOn === 0 ? 0 : 1,
  };
});

/** For signed-in pages outside the app, such as choosing a username. */
export async function requireSession(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(SIGN_IN_PATH);
  return user;
}

/** For app pages: sends signed-out visitors to sign in, and anyone without a username to pick one. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await requireSession();
  if (!user.username) redirect(WELCOME_PATH);
  return user;
}
