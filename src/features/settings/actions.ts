"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/features/auth/session";
import { settingsSchema, timeZoneSchema } from "@/features/settings/schema";
import { fail, succeed, type ActionResult } from "@/lib/action-result";
import { db } from "@/lib/db";

const SIGNED_OUT = "Your session has ended. Sign in again.";

export async function updateSettings(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);

  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return fail("Check the highlighted fields.", fieldErrors);
  }

  await db().user.update({ where: { id: user.id }, data: parsed.data });
  refresh();
  return succeed();
}

export async function setTimeZone(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);

  const parsed = timeZoneSchema.safeParse(input);
  if (!parsed.success) return fail("That time zone is not recognised.");

  await db().user.update({ where: { id: user.id }, data: { timezone: parsed.data } });
  refresh();
  return succeed();
}
