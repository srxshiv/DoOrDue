import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/features/auth/session";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { canonicalizeTimeZone, FALLBACK_TIME_ZONE, listTimeZones } from "@/lib/time-zone";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Your profile, your clock and how the app looks." />
      <Suspense
        fallback={
          <div role="status" aria-label="Loading" className="flex flex-col gap-8">
            <Skeleton className="h-40 w-full max-w-3xl rounded-xl" />
            <Skeleton className="h-56 w-full max-w-3xl rounded-xl" />
          </div>
        }
      >
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  const user = await requireUser();
  const timezone = canonicalizeTimeZone(user.timezone ?? FALLBACK_TIME_ZONE);
  return (
    <SettingsForm
      name={user.name}
      email={user.email}
      key={`${timezone}:${user.weekStartsOn}`}
      timezone={timezone}
      timeZones={listTimeZones(timezone)}
      weekStartsOn={user.weekStartsOn}
    />
  );
}
