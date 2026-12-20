"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setTimeZone } from "@/features/settings/actions";
import { isSameTimeZone } from "@/lib/time-zone";

const DISMISSED_KEY = "time-zone-banner-dismissed";

function subscribe() {
  return () => {};
}

function readDismissedZone(): string | null {
  return window.sessionStorage.getItem(DISMISSED_KEY);
}

function readDeviceZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Adopts the device's zone for a new account, and offers to switch when a returning user's
 * device and profile disagree (travel, or a Google sign-up on another machine).
 */
export function TimeZoneSync({ profileZone }: { profileZone: string | null }) {
  const deviceZone = useSyncExternalStore(subscribe, readDeviceZone, () => null);
  const storedDismissal = useSyncExternalStore(subscribe, readDismissedZone, () => null);
  const [dismissedNow, setDismissedNow] = useState<string | null>(null);
  const dismissedFor = dismissedNow ?? storedDismissal;
  const [pending, startTransition] = useTransition();
  const zonesAgree = useMemo(
    () => deviceZone !== null && profileZone !== null && isSameTimeZone(profileZone, deviceZone),
    [profileZone, deviceZone],
  );

  useEffect(() => {
    if (profileZone !== null || !deviceZone) return;
    void setTimeZone(deviceZone);
  }, [profileZone, deviceZone]);

  if (!deviceZone || !profileZone || zonesAgree || dismissedFor === deviceZone) return null;

  function dismiss(zone: string) {
    window.sessionStorage.setItem(DISMISSED_KEY, zone);
    setDismissedNow(zone);
  }

  function switchZone(zone: string) {
    startTransition(async () => {
      const result = await setTimeZone(zone);
      if (!result.ok) toast.error(result.error);
    });
  }

  return (
    <div
      role="status"
      className="bg-muted flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2 text-sm"
    >
      <p>
        Your device is on <strong>{deviceZone.replaceAll("_", " ")}</strong>, but your habits use{" "}
        <strong>{profileZone.replaceAll("_", " ")}</strong>.
      </p>
      <div className="flex gap-2">
        <Button size="sm" disabled={pending} onClick={() => switchZone(deviceZone)}>
          Switch
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => dismiss(deviceZone)}>
          Keep
        </Button>
      </div>
    </div>
  );
}
