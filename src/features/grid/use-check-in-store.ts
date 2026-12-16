"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { setCheckIn } from "@/features/checkins/actions";
import type { CheckInEntry } from "@/features/checkins/schema";
import { makeCellKey, type PendingValue } from "@/features/grid/records";
import type { LocalDate } from "@/features/habits/rules/local-date";
import { fail } from "@/lib/action-result";

function toEntryMap(entries: readonly CheckInEntry[]): Map<string, CheckInEntry> {
  return new Map(entries.map((entry) => [makeCellKey(entry.habitId, entry.date), entry]));
}

/** Server entries with the saves this page has made since laid over them. */
function withRecent(
  entries: readonly CheckInEntry[],
  recent: ReadonlyMap<string, CheckInEntry>,
): Map<string, CheckInEntry> {
  const merged = toEntryMap(entries);
  for (const [key, entry] of recent) {
    if (entry.value === 0) merged.delete(key);
    else merged.set(key, entry);
  }
  return merged;
}

function without<K, V>(map: ReadonlyMap<K, V>, key: K): Map<K, V> {
  const next = new Map(map);
  next.delete(key);
  return next;
}

/**
 * The grid's check-ins: what the server has saved, plus changes the user has made that are
 * still on their way. A change shows at once and is saved in the background; if the server
 * refuses it, the cell goes back and a message says why.
 */
export function useCheckInStore(
  entries: readonly CheckInEntry[],
  /** Called when a save lands after the grid was left, so the page now showing can catch up. */
  onSavedAfterLeaving?: () => void,
) {
  const [saved, setSaved] = useState(() => toEntryMap(entries));
  // Saves made since the page last asked the server for fresh data. A refresh that was already
  // on its way when one of them landed does not know about it, so they are laid back over
  // whatever the server sends.
  const [recent, setRecent] = useState<ReadonlyMap<string, CheckInEntry>>(() => new Map());
  const [adopted, setAdopted] = useState(entries);
  if (adopted !== entries) {
    setAdopted(entries);
    setSaved(withRecent(entries, recent));
  }

  const [pending, setPending] = useState<ReadonlyMap<string, PendingValue>>(() => new Map());
  const desired = useRef(new Map<string, number>());
  const inFlight = useRef(new Set<string>());
  const mounted = useRef(true);
  // Saves the server's data has not been fetched since. The page shown after leaving may have
  // been drawn without them, even when they finished before the grid was gone.
  const unseenSaves = useRef(0);
  const afterLeaving = useRef(onSavedAfterLeaving);
  useEffect(() => {
    afterLeaving.current = onSavedAfterLeaving;
  });
  useEffect(() => {
    mounted.current = true;
    const flying = inFlight.current;
    return () => {
      mounted.current = false;
      // A save still on its way refreshes once it lands; see `send`.
      if (unseenSaves.current > 0 && flying.size === 0) afterLeaving.current?.();
    };
  }, []);

  const send = useCallback(async (habitId: string, date: LocalDate) => {
    const key = makeCellKey(habitId, date);
    if (inFlight.current.has(key)) return;

    inFlight.current.add(key);
    let savedAny = false;
    try {
      for (;;) {
        const value = desired.current.get(key);
        if (value === undefined) return;

        const result = await setCheckIn({ habitId, date, value }).catch(() =>
          fail("Could not save. Check your connection and try again."),
        );

        if (result.ok) {
          savedAny = true;
          unseenSaves.current += 1;
          const entry = result.data;
          setSaved((current) =>
            entry.value === 0 ? without(current, key) : new Map(current).set(key, entry),
          );
          setRecent((current) => new Map(current).set(key, entry));
        } else {
          toast.error(result.error, { id: "check-in-failed" });
        }

        // The user changed the cell again while this was saving: send the newer value too.
        if (result.ok && desired.current.get(key) !== value) continue;
        desired.current.delete(key);
        setPending((current) => without(current, key));
        return;
      }
    } finally {
      inFlight.current.delete(key);
      // Moving to another week or to the month view drew that page without this save.
      if (savedAny && !mounted.current) afterLeaving.current?.();
    }
  }, []);

  const setValue = useCallback(
    (habitId: string, date: LocalDate, value: number) => {
      const key = makeCellKey(habitId, date);
      desired.current.set(key, value);
      setPending((current) => new Map(current).set(key, { habitId, date, value }));
      // Sent at once, so a reload or a change of view right after a click cannot lose it. Taps
      // made while a save is under way are folded into the one request that follows it.
      void send(habitId, date);
    },
    [send],
  );

  const saving = pending.size > 0;
  useEffect(() => {
    if (!saving) return;
    // A change still on its way would be lost by leaving now, so the browser asks first.
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saving]);

  /** Call just before asking the server for fresh data: everything saved so far will be in it. */
  const noteRefresh = useCallback(() => {
    unseenSaves.current = 0;
    setRecent(new Map());
  }, []);

  /** Takes in a value saved some other way, such as by stopping a clock. */
  const applySaved = useCallback((entry: CheckInEntry) => {
    const key = makeCellKey(entry.habitId, entry.date);
    setSaved((current) =>
      entry.value === 0 ? without(current, key) : new Map(current).set(key, entry),
    );
    setRecent((current) => new Map(current).set(key, entry));
  }, []);

  return { saved, pending, saving, setValue, noteRefresh, applySaved };
}
