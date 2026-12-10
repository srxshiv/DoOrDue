"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseDuration, type BareUnit } from "@/lib/duration";
import { formatDuration, formatNumber } from "@/lib/format";

type AmountEditorProps = {
  /** Time is typed as "4h" or "3h 30m"; a count as a whole number. */
  kind: "time" | "count";
  /** What a number typed on its own means, for time. */
  bareUnit?: BareUnit;
  initialText: string;
  /** Select the starting text so typing replaces it, rather than adding to it. */
  selectInitial?: boolean;
  label: string;
  submitLabel: string;
  /** The most that may be entered. */
  max: number;
  /** "glasses", for a count. */
  unit?: string;
  onSubmit: (value: number) => void;
  /** More buttons, shown before the submit button. */
  children?: ReactNode;
};

type Reading = { value: number } | { error: string } | null;

function read(text: string, kind: "time" | "count", bareUnit: BareUnit, max: number): Reading {
  if (text.trim() === "") return null;
  const value =
    kind === "time"
      ? parseDuration(text, bareUnit)
      : /^\d+$/.test(text.trim())
        ? Number(text.trim())
        : null;
  if (value === null) {
    return { error: kind === "time" ? "Try 4h, 3h 30m, 90m or 1:30." : "Enter a whole number." };
  }
  if (value > max) {
    return { error: kind === "time" ? `At most ${formatDuration(max)}.` : "That is too many." };
  }
  return { value };
}

/** A field for an exact amount, with what it will be read as shown while it is typed. */
export function AmountEditor(props: AmountEditorProps) {
  const { kind, bareUnit = "minutes", initialText, selectInitial = false, label } = props;
  const { submitLabel, max, unit, onSubmit, children } = props;
  const id = useId();
  const [text, setText] = useState(initialText);
  const [submitted, setSubmitted] = useState(false);
  const reading = read(text, kind, bareUnit, max);
  const error = reading && "error" in reading ? reading.error : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Stops the grid around the editor from treating Enter as a tap on the cell.
    event.stopPropagation();
    setSubmitted(true);
    if (reading && "value" in reading) onSubmit(reading.value);
  }

  let note: string;
  if (error) note = error;
  else if (reading && "value" in reading) {
    note =
      kind === "time"
        ? `= ${formatDuration(reading.value)}`
        : `= ${[formatNumber(reading.value), unit].filter(Boolean).join(" ")}`;
  } else note = kind === "time" ? "Like 4h, 3h 30m or 90m." : "A whole number.";

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>{label}</Label>
        <Input
          id={id}
          autoFocus
          autoComplete="off"
          inputMode={kind === "time" ? "text" : "numeric"}
          value={text}
          aria-invalid={error && submitted ? true : undefined}
          aria-describedby={`${id}-note`}
          onFocus={(event) => {
            const input = event.currentTarget;
            if (selectInitial) input.select();
            else input.setSelectionRange(input.value.length, input.value.length);
          }}
          onChange={(event) => {
            setText(event.target.value);
            setSubmitted(false);
          }}
        />
        <p
          id={`${id}-note`}
          aria-live="polite"
          className={
            error && submitted
              ? "text-destructive text-sm"
              : "text-muted-foreground text-sm tabular-nums"
          }
        >
          {note}
        </p>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {children}
        <Button type="submit" disabled={reading === null}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
