import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "@/features/auth/auth";
import { SIGN_IN_PATH } from "@/features/auth/paths";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  timezone: string | null;
  weekStartsOn: 0 | 1;
};

/** The signed-in user, verified against the database. Deduplicated within one request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, image, timezone, weekStartsOn } = session.user;
  return {
    id,
    name,
    email,
    image: image ?? null,
    timezone: timezone ?? null,
    weekStartsOn: weekStartsOn === 0 ? 0 : 1,
  };
});

/** For pages: sends signed-out visitors to sign in. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(SIGN_IN_PATH);
  return user;
}
