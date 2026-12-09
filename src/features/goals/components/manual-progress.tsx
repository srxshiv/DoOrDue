"use client";

import { Plus } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { setGoalManualValue } from "@/features/goals/actions";
import { formatNumber } from "@/lib/format";

type ManualProgressProps = {
  goalId: string;
  name: string;
  value: number;
  unit: string;
};

/** Records progress on a goal that no habit feeds: add to the total, or correct it outright. */
export function ManualProgress({ goalId, name, value, unit }: ManualProgressProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [pending, startTransition] = useTransition();
  const typed = /^\d+$/.test(amount.trim()) ? Number(amount.trim()) : null;

  function save(next: number) {
    startTransition(async () => {
      const result = await setGoalManualValue(goalId, next);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Progress recorded");
      setAmount("");
      setOpen(false);
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (typed !== null) save(value + typed);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" aria-label={`Log progress on ${name}`}>
          <Plus data-icon="inline-start" />
          Log progress
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`amount-${goalId}`}>Amount{unit ? ` (${unit})` : ""}</Label>
            <Input
              id={`amount-${goalId}`}
              inputMode="numeric"
              autoFocus
              value={amount}
              placeholder="0"
              onChange={(event) => setAmount(event.target.value)}
            />
            <p className="text-muted-foreground text-xs">
              So far: {formatNumber(value)}
              {unit ? ` ${unit}` : ""}
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1" disabled={pending || typed === null}>
              Add
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              disabled={pending || typed === null}
              onClick={() => typed !== null && save(typed)}
            >
              Set as total
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
