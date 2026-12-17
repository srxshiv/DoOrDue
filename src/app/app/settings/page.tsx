import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountSettings } from "@/features/auth/components/account-settings";
import { requireUser } from "@/features/auth/session";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { canonicalizeTimeZone, FALLBACK_TIME_ZONE, listTimeZones } from "@/lib/time-zone";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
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
    <div className="flex max-w-2xl flex-col gap-4">
      <AccountSettings
        username={user.username ?? ""}
        email={user.email}
        emailVerified={user.emailVerified}
      />
      <SettingsForm
        name={user.name}
        key={`${timezone}:${user.weekStartsOn}`}
        timezone={timezone}
        timeZones={listTimeZones(timezone)}
        weekStartsOn={user.weekStartsOn}
      />
    </div>
  );
}
