import {
  CalendarClock,
  CircleCheck,
  CircleX,
  Pause,
  TrendingUp,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { GOAL_STATUS_LABELS } from "@/features/goals/describe";
import type { GoalStatus } from "@/features/goals/progress";
import { cn } from "@/lib/utils";

type Tone = { icon: LucideIcon; badge: string; glyph: string; meter: string };

/** Each state has its own icon and wording; colour only backs them up. */
export const GOAL_STATUS_TONES: Record<GoalStatus, Tone> = {
  on_track: { icon: TrendingUp, badge: "bg-brand/12", glyph: "text-brand", meter: "text-brand" },
  at_risk: { icon: TriangleAlert, badge: "bg-warn/20", glyph: "text-warn", meter: "text-warn" },
  completed: { icon: CircleCheck, badge: "bg-brand/12", glyph: "text-brand", meter: "text-brand" },
  missed: {
    icon: CircleX,
    badge: "bg-destructive/10",
    glyph: "text-destructive",
    meter: "text-destructive",
  },
  paused: {
    icon: Pause,
    badge: "bg-muted",
    glyph: "text-muted-foreground",
    meter: "text-muted-foreground",
  },
  upcoming: {
    icon: CalendarClock,
    badge: "bg-muted",
    glyph: "text-muted-foreground",
    meter: "text-muted-foreground",
  },
};

export function GoalStatusBadge({ status, className }: { status: GoalStatus; className?: string }) {
  const { icon: Icon, badge, glyph } = GOAL_STATUS_TONES[status];
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        badge,
        className,
      )}
    >
      <Icon aria-hidden className={cn("size-3.5", glyph)} strokeWidth={2.25} />
      {GOAL_STATUS_LABELS[status]}
    </span>
  );
}
