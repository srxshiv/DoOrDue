"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BareUnit } from "@/lib/duration";
import { formatDuration, formatNumber } from "@/lib/format";

type AmountEditorProps = {
  /** Time is typed as hours and minutes, in two boxes; a count as one whole number. */
  kind: "time" | "count";
  /** The amount the editor opens with. */
  initialValue: number;
  /** A digit typed on a cell to open the editor. It replaces the amount, as in a spreadsheet. */
  typed?: string;
  /** For time, the box a habit's amounts are mostly given in: hours once its target is an hour. */
  bareUnit?: BareUnit;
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

const WHOLE = /^\d+$/;

function readCount(text: string, max: number): Reading {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  if (!WHOLE.test(trimmed)) return { error: "Enter a whole number." };
  const value = Number(trimmed);
  return value > max ? { error: "That is too many." } : { value };
}

/** An empty box counts as none, so "2" hours with the minutes left blank is 2 hours. */
function readTime(hours: string, minutes: string, max: number): Reading {
  const parts = [hours.trim(), minutes.trim()];
  if (parts.every((part) => part === "")) return null;
  if (parts.some((part) => part !== "" && !WHOLE.test(part))) {
    return { error: "Whole hours and minutes only." };
  }
  const value = Number(parts[0] || 0) * 60 + Number(parts[1] || 0);
  return value > max ? { error: `At most ${formatDuration(max)}.` } : { value };
}

function selectOnFocus(select: boolean) {
  return (event: { currentTarget: HTMLInputElement }) => {
    const input = event.currentTarget;
    if (select) input.select();
    else input.setSelectionRange(input.value.length, input.value.length);
  };
}

/** A field for an exact amount, with what it will be read as shown while it is typed. */
export function AmountEditor(props: AmountEditorProps) {
  const { kind, initialValue, typed, bareUnit = "minutes", label } = props;
  const { submitLabel, max, unit, onSubmit, children } = props;
  const id = useId();
  const [count, setCount] = useState(() => typed ?? String(initialValue));
  const [hours, setHours] = useState(() => {
    if (typed !== undefined) return bareUnit === "hours" ? typed : "";
    return String(Math.floor(initialValue / 60));
  });
  const [minutes, setMinutes] = useState(() => {
    if (typed !== undefined) return bareUnit === "minutes" ? typed : "";
    return String(initialValue % 60);
  });
  const [submitted, setSubmitted] = useState(false);
  const reading = kind === "time" ? readTime(hours, minutes, max) : readCount(count, max);
  const error = reading && "error" in reading ? reading.error : null;
  const selectInitial = typed === undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Stops the grid around the editor from treating Enter as a tap on the cell.
    event.stopPropagation();
    setSubmitted(true);
    if (reading && "value" in reading) onSubmit(reading.value);
  }

  function edit(update: (text: string) => void) {
    return (event: { target: HTMLInputElement }) => {
      update(event.target.value);
      setSubmitted(false);
    };
  }

  let note: string;
  if (error) note = error;
  else if (reading && "value" in reading) {
    note =
      kind === "time"
        ? `= ${formatDuration(reading.value)}`
        : `= ${[formatNumber(reading.value), unit].filter(Boolean).join(" ")}`;
  } else note = kind === "time" ? "Hours, minutes, or both." : "A whole number.";

  const invalid = error && submitted ? true : undefined;
  const field = (fieldId: string, text: string, onChange: (text: string) => void) => ({
    id: fieldId,
    value: text,
    inputMode: "numeric" as const,
    autoComplete: "off",
    "aria-invalid": invalid,
    "aria-describedby": `${id}-note`,
    onChange: edit(onChange),
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      {kind === "time" ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm leading-none font-medium">{label}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["hours", "Hours", hours, setHours],
                ["minutes", "Minutes", minutes, setMinutes],
              ] as const
            ).map(([box, boxLabel, text, setText]) => (
              <div key={box} className="flex flex-col gap-1.5">
                <Label htmlFor={`${id}-${box}`} className="text-muted-foreground text-xs">
                  {boxLabel}
                </Label>
                <Input
                  {...field(`${id}-${box}`, text, setText)}
                  autoFocus={box === bareUnit}
                  onFocus={selectOnFocus(selectInitial)}
                  className="tabular-nums"
                />
              </div>
            ))}
          </div>
        </fieldset>
      ) : (
        <div className="flex flex-col gap-2">
          <Label htmlFor={id}>{label}</Label>
          <Input {...field(id, count, setCount)} autoFocus onFocus={selectOnFocus(selectInitial)} />
        </div>
      )}
      <p
        id={`${id}-note`}
        aria-live="polite"
        className={
          invalid ? "text-destructive text-sm" : "text-muted-foreground text-sm tabular-nums"
        }
      >
        {note}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        {children}
        <Button type="submit" disabled={reading === null}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
