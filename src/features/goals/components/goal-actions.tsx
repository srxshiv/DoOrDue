"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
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
  deleteGoal,
  setGoalArchived,
  setGoalCompleted,
  setGoalPaused,
} from "@/features/goals/actions";
import type { GoalStatus } from "@/features/goals/progress";
import type { ActionResult } from "@/lib/action-result";

type GoalActionsProps = {
  id: string;
  name: string;
  status: GoalStatus;
  paused: boolean;
  markedComplete: boolean;
  archived: boolean;
};

export function GoalActions({
  id,
  name,
  status,
  paused,
  markedComplete,
  archived,
}: GoalActionsProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult>, done: string) {
    startTransition(async () => {
      const result = await action();
      if (result.ok) toast.success(done);
      else toast.error(result.error);
    });
  }

  // "Mark as complete" is for calling a goal done by hand; one the numbers already finished needs no such thing.
  const canMarkComplete = !markedComplete && status !== "completed";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" disabled={pending} aria-label={`Actions for ${name}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          {!archived && (
            <>
              <DropdownMenuItem asChild>
                <Link href={`/app/goals/${id}/edit`}>Edit</Link>
              </DropdownMenuItem>
              {markedComplete ? (
                <DropdownMenuItem
                  onSelect={() => run(() => setGoalCompleted(id, false), "Goal reopened")}
                >
                  Reopen
                </DropdownMenuItem>
              ) : (
                canMarkComplete && (
                  <DropdownMenuItem
                    onSelect={() => run(() => setGoalCompleted(id, true), "Goal marked complete")}
                  >
                    Mark as complete
                  </DropdownMenuItem>
                )
              )}
              {paused ? (
                <DropdownMenuItem
                  onSelect={() => run(() => setGoalPaused(id, false), "Goal resumed")}
                >
                  Resume
                </DropdownMenuItem>
              ) : (
                (status === "on_track" || status === "at_risk" || status === "upcoming") && (
                  <DropdownMenuItem
                    onSelect={() => run(() => setGoalPaused(id, true), "Goal paused")}
                  >
                    Pause
                  </DropdownMenuItem>
                )
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => run(() => setGoalArchived(id, true), "Goal archived")}
              >
                Archive
              </DropdownMenuItem>
            </>
          )}
          {archived && (
            <DropdownMenuItem
              onSelect={() => run(() => setGoalArchived(id, false), "Goal restored")}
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
              This removes the goal. Your habits and their check-ins are not touched. To keep it for
              the record, archive it instead.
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
                run(() => deleteGoal(id), "Goal deleted");
              }}
            >
              Delete goal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
