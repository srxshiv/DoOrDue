"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  deleteHabit,
  moveHabit,
  pauseHabit,
  resumeHabit,
  setHabitArchived,
} from "@/features/habits/actions";
import type { ActionResult } from "@/lib/action-result";

type HabitActionsProps = {
  id: string;
  name: string;
  archived: boolean;
  paused: boolean;
  /** Omit both on a page that shows one habit, where there is nothing to reorder. */
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  /** Where to go once the habit is deleted, when the current page would no longer exist. */
  afterDeleteHref?: string;
  triggerVariant?: "ghost" | "outline";
};

export function HabitActions({
  id,
  name,
  archived,
  paused,
  canMoveUp,
  canMoveDown,
  afterDeleteHref,
  triggerVariant = "ghost",
}: HabitActionsProps) {
  const router = useRouter();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const reorderable = canMoveUp !== undefined && canMoveDown !== undefined;

  function run(action: () => Promise<ActionResult>, done?: string, thenGoTo?: string) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (done) toast.success(done);
      if (thenGoTo) router.push(thenGoTo);
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant={triggerVariant}
            size="icon"
            disabled={pending}
            aria-label={`Actions for ${name}`}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          {!archived && (
            <>
              <DropdownMenuItem asChild>
                <Link href={`/app/habits/${id}/edit`}>Edit</Link>
              </DropdownMenuItem>
              {paused ? (
                <DropdownMenuItem onSelect={() => run(() => resumeHabit(id), "Habit resumed")}>
                  Resume
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => run(() => pauseHabit(id), "Habit paused")}>
                  Pause
                </DropdownMenuItem>
              )}
              {reorderable && (
                <>
                  <DropdownMenuItem
                    disabled={!canMoveUp}
                    onSelect={() => run(() => moveHabit(id, "up"))}
                  >
                    Move up
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={!canMoveDown}
                    onSelect={() => run(() => moveHabit(id, "down"))}
                  >
                    Move down
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => run(() => setHabitArchived(id, true), "Habit archived")}
              >
                Archive
              </DropdownMenuItem>
            </>
          )}
          {archived && (
            <DropdownMenuItem
              onSelect={() => run(() => setHabitArchived(id, false), "Habit restored")}
            >
              Restore
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmingDelete(true)}>
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmingDelete} onOpenChange={setConfirmingDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{name}”?</DialogTitle>
            <DialogDescription>
              This removes the habit and every check-in you made for it. It cannot be undone. To
              keep the history, archive it instead.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmingDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => {
                setConfirmingDelete(false);
                run(() => deleteHabit(id), "Habit deleted", afterDeleteHref);
              }}
            >
              Delete habit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
