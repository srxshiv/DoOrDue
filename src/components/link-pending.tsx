"use client";

import { useLinkStatus } from "next/link";

/**
 * Marks the link it sits in while that link's page is on the way. It draws nothing itself: the
 * styles in globals.css key off the mark, pressing the link in and dimming what is about to be
 * replaced.
 */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? <span data-link-pending hidden /> : null;
}
