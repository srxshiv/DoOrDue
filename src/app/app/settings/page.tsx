import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { canonicalizeTimeZone, FALLBACK_TIME_ZONE, listTimeZones } from "@/lib/time-zone";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const timezone = canonicalizeTimeZone(user.timezone ?? FALLBACK_TIME_ZONE);
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <SettingsForm
        name={user.name}
        email={user.email}
        key={`${timezone}:${user.weekStartsOn}`}
        timezone={timezone}
        timeZones={listTimeZones(timezone)}
        weekStartsOn={user.weekStartsOn}
      />
    </>
  );
}
