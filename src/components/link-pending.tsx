"use client";

import { useLinkStatus } from "next/link";
import { cn } from "@/lib/utils";

/** A thin pulsing line under the link that was just followed, until its page arrives. Its parent must be `relative`. */
export function LinkPending({ className }: { className?: string }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "bg-foreground/50 absolute inset-x-2 bottom-0.5 h-0.5 animate-pulse rounded-full",
        className,
      )}
    />
  );
}
