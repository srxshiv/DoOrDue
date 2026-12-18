"use client";

import { AlertCircle, ArrowRight, Check, Info, Loader2, X, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { authClient } from "@/features/auth/auth-client";
import {
  CODE_LENGTH,
  isValidUsername,
  scorePassword,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
} from "@/features/auth/schema";
import { cn } from "@/lib/utils";

type FieldProps = {
  id: string;
  label: string;
  /** Numbers the field, as the sign-in pages do: 01, 02, … */
  index?: number;
  icon?: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  /** Shown under the input while there is no error. */
  hint?: ReactNode;
  /** Sits beside the label, such as an "optional" tag or a "Forgot password?" link. */
  labelAside?: ReactNode;
  /** Sits at the right-hand end of the input; trailingWidth keeps the text clear of it. */
  trailing?: ReactNode;
  trailingWidth?: "sm" | "md" | "lg";
  type?: "text" | "email" | "password";
  autoComplete: string;
  autoFocus?: boolean;
  inputMode?: "text" | "email";
  placeholder?: string;
};

const TRAILING_PADDING = { sm: "pr-12", md: "pr-[4.5rem]", lg: "pr-[6.5rem]" } as const;

/** The label row: on the sign-in pages a numbered, monospaced caption. */
function FieldLabel({
  htmlFor,
  index,
  children,
  aside,
}: {
  htmlFor: string;
  index?: number;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        {index !== undefined && (
          <span
            aria-hidden
            className="text-muted-foreground group-focus-within/field:bg-lime group-focus-within/field:text-on-lime rounded-[0.3rem] px-1 py-px font-mono text-[0.6875rem] tabular-nums transition-colors duration-300"
          >
            {String(index).padStart(2, "0")}
          </span>
        )}
        <Label
          htmlFor={htmlFor}
          className="text-[0.9375rem] font-medium in-[.poster]:font-mono in-[.poster]:text-[0.75rem] in-[.poster]:tracking-[0.12em] in-[.poster]:uppercase"
        >
          {children}
        </Label>
      </div>
      {aside}
    </div>
  );
}

export function AuthField({
  id,
  label,
  index,
  icon: Icon,
  value,
  onChange,
  onBlur,
  error,
  hint,
  labelAside,
  trailing,
  trailingWidth = "sm",
  type = "text",
  autoComplete,
  autoFocus,
  inputMode,
  placeholder,
}: FieldProps) {
  const messageId = `${id}-message`;
  const message = error ?? hint;
  return (
    <div className="group/field flex flex-col gap-2">
      <FieldLabel htmlFor={id} index={index} aside={labelAside}>
        {label}
      </FieldLabel>
      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden
            className="text-muted-foreground group-focus-within/field:text-primary pointer-events-none absolute top-1/2 left-4 z-10 size-[18px] -translate-y-1/2 transition-colors"
          />
        )}
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          inputMode={inputMode}
          placeholder={placeholder}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            "border-input text-foreground placeholder:text-muted-foreground/65 aria-invalid:border-destructive h-(--field-h) w-full min-w-0 rounded-(--field-radius) border-(length:--field-border) bg-(--field-bg) text-base transition-[border-color,box-shadow,translate] duration-200 ease-out outline-none hover:border-[color-mix(in_oklab,var(--foreground)_42%,transparent)] focus-visible:translate-(--field-lift) focus-visible:border-(--field-focus-border) focus-visible:shadow-(--field-focus) in-[.poster]:text-[1.0625rem] aria-invalid:shadow-(--field-invalid)",
            Icon ? "pl-11" : "pl-4",
            trailing ? TRAILING_PADDING[trailingWidth] : "pr-4",
          )}
        />
        {trailing && (
          <span className="absolute inset-y-0 right-0 flex items-center gap-1.5 pr-1.5">
            {trailing}
          </span>
        )}
      </div>
      {message && (
        <p
          id={messageId}
          className={cn(
            "text-sm",
            error ? "text-destructive in-[.poster]:font-medium" : "text-muted-foreground",
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}

/** A small round badge at the end of a field: a tick when it's right, a cross when it isn't. */
function StatusMark({ tone }: { tone: "ok" | "bad" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "animate-pop border-ink flex size-6 items-center justify-center rounded-full border-[1.5px]",
        tone === "ok" ? "bg-lime text-on-lime" : "bg-due text-white",
      )}
    >
      {tone === "ok" ? (
        <Check className="size-3.5" strokeWidth={3.25} />
      ) : (
        <X className="size-3.5" strokeWidth={3.25} />
      )}
    </span>
  );
}

export function PasswordField({
  matched,
  ...props
}: Omit<FieldProps, "type" | "trailing" | "trailingWidth" | "icon"> & {
  /** Ticks the field, such as when a confirmation matches. */
  matched?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <AuthField
      {...props}
      type={visible ? "text" : "password"}
      trailingWidth={matched ? "lg" : "md"}
      trailing={
        <>
          {matched && <StatusMark tone="ok" />}
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            aria-pressed={visible}
            className="text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:ring-ring/50 flex h-9 w-14 items-center justify-center rounded-[0.55rem] font-mono text-[0.6875rem] tracking-[0.12em] uppercase transition-colors outline-none focus-visible:ring-3"
          >
            {visible ? "Hide" : "Show"}
            <span className="sr-only"> {props.label.toLowerCase()}</span>
          </button>
        </>
      }
    />
  );
}

export type Availability = "idle" | "checking" | "available" | "taken" | "unknown";

/** Asks the server whether a well-formed username is free, a moment after typing stops. */
export function useUsernameAvailability(username: string): Availability {
  const candidate = username.trim();
  const wellFormed = isValidUsername(candidate);
  const [answer, setAnswer] = useState<{ username: string; available: boolean | null }>();

  useEffect(() => {
    if (!wellFormed) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const { data } = await authClient
        .isUsernameAvailable({ username: candidate })
        .catch(() => ({ data: null }));
      if (!cancelled) setAnswer({ username: candidate, available: data?.available ?? null });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [candidate, wellFormed]);

  if (!wellFormed) return "idle";
  if (answer?.username !== candidate) return "checking";
  if (answer.available === null) return "unknown";
  return answer.available ? "available" : "taken";
}

export function UsernameField({
  availability,
  error,
  ...props
}: Omit<FieldProps, "type" | "trailing" | "trailingWidth" | "icon" | "hint" | "autoComplete"> & {
  availability: Availability;
}) {
  const shownError = error ?? (availability === "taken" ? "That username is taken" : undefined);
  const hint =
    availability === "available" ? (
      <span className="text-foreground font-medium">@{props.value.trim()} is available</span>
    ) : (
      `${USERNAME_MIN_LENGTH}–${USERNAME_MAX_LENGTH} characters: a–z, 0–9, _ and .`
    );
  const status: Record<Availability, ReactNode> = {
    idle: null,
    unknown: null,
    checking: <Loader2 aria-hidden className="text-muted-foreground size-[18px] animate-spin" />,
    available: <StatusMark tone="ok" />,
    taken: <StatusMark tone="bad" />,
  };
  return (
    <AuthField
      {...props}
      autoComplete="username"
      error={shownError}
      hint={hint}
      trailing={
        status[availability] && (
          <span className="pointer-events-none flex w-9 justify-center">
            {status[availability]}
          </span>
        )
      }
    />
  );
}

/** "optional", with the reason to fill it in anyway on hover or focus. */
export function OptionalTag({ reason }: { reason: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground hover:border-foreground focus-visible:ring-ring/50 border-input inline-flex items-center gap-1.5 rounded-[0.4rem] border border-dashed py-0.5 pr-1.5 pl-2 font-mono text-[0.6875rem] tracking-[0.12em] uppercase transition-colors outline-none focus-visible:ring-3"
        >
          optional
          <Info className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6} className="max-w-64 text-[0.8125rem] leading-snug">
        {reason}
      </TooltipContent>
    </Tooltip>
  );
}

const STRENGTH = [
  { label: "Too short", tone: "" },
  { label: "Weak", tone: "bg-due" },
  { label: "Okay", tone: "bg-[oklch(0.8_0.15_80)]" },
  { label: "Good", tone: "bg-cell-1" },
  { label: "Strong", tone: "bg-lime" },
] as const;

/** Four squares that fill like days on the grid as the password gets harder to guess. */
export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const score = scorePassword(password);
  const { label, tone } = STRENGTH[score];
  return (
    <span className="flex items-center gap-2.5" aria-live="polite">
      <span aria-hidden className="flex gap-1">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn(
              "size-2.5 rounded-[3px] border transition-colors duration-300",
              step <= score ? `${tone} border-ink/60` : "border-ink/25",
            )}
          />
        ))}
      </span>
      <span className="text-muted-foreground min-w-[4.5rem] text-right font-mono text-[0.6875rem] tracking-[0.12em] uppercase">
        {label}
      </span>
    </span>
  );
}

/** One input behind six cells, so typing, pasting and one-time-code autofill all just work. */
export function CodeInput({
  id,
  value,
  onChange,
  error,
  autoFocus,
  index,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoFocus?: boolean;
  index?: number;
}) {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, CODE_LENGTH - 1);
  const messageId = `${id}-message`;
  return (
    <div className="group/field flex flex-col gap-2.5">
      <FieldLabel htmlFor={id} index={index}>
        Verification code
      </FieldLabel>
      <div className="relative">
        <input
          id={id}
          name={id}
          value={value}
          onChange={(event) =>
            onChange(event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))
          }
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : undefined}
          className="absolute inset-0 z-10 w-full cursor-text text-base opacity-0"
        />
        <div aria-hidden className="grid grid-cols-6 gap-2 sm:gap-2.5">
          {Array.from({ length: CODE_LENGTH }, (_, cell) => {
            const digit = value[cell] ?? "";
            return (
              <span
                key={cell}
                data-filled={digit !== "" || undefined}
                data-active={(focused && cell === active) || undefined}
                data-invalid={error ? true : undefined}
                className="border-input data-filled:border-primary/45 data-filled:bg-primary/12 data-filled:text-primary data-invalid:border-destructive in-[.poster]:data-filled:border-ink in-[.poster]:data-filled:bg-lime in-[.poster]:data-filled:text-on-lime flex aspect-square max-h-16 items-center justify-center rounded-(--field-radius) border-(length:--field-border) bg-(--field-bg) text-2xl font-semibold tabular-nums transition-[border-color,box-shadow,translate,background-color] duration-200 data-active:translate-(--field-lift) data-active:border-(--field-focus-border) data-active:shadow-(--field-focus)"
              >
                {digit}
              </span>
            );
          })}
        </div>
      </div>
      {error && (
        <p id={messageId} className="text-destructive text-sm in-[.poster]:font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="bg-destructive/10 text-destructive in-[.poster]:border-due flex items-start gap-2.5 rounded-(--field-radius) px-4 py-3 text-sm in-[.poster]:rounded-[0.5rem] in-[.poster]:border-l-4 in-[.poster]:font-medium"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

/** The form's main button. On hover a second colour sweeps across it from the left. */
export function SubmitButton({
  pending,
  children,
  pendingLabel,
  className,
}: {
  pending: boolean;
  children: ReactNode;
  pendingLabel: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "group/submit bg-primary text-primary-foreground focus-visible:ring-ring/50 relative isolate mt-1 flex h-(--field-h) w-full items-center justify-center gap-2.5 overflow-hidden rounded-(--field-radius) px-5 text-base font-semibold transition-[color,translate] duration-300 outline-none before:absolute before:inset-0 before:-z-10 before:origin-left before:scale-x-0 before:bg-(--submit-sweep) before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.7,0,0.2,1)] focus-visible:ring-3 enabled:hover:text-(--submit-sweep-fg) enabled:hover:before:scale-x-100 enabled:active:translate-y-px disabled:opacity-75 in-[.poster]:text-[1.0625rem]",
        className,
      )}
    >
      {pending ? (
        <>
          <Loader2 className="size-[18px] animate-spin" />
          {pendingLabel}
        </>
      ) : (
        <>
          {children}
          <ArrowRight className="size-[18px] transition-transform duration-300 group-hover/submit:translate-x-1" />
        </>
      )}
    </button>
  );
}

/** Counts down before the same code can be asked for again. */
export function useCooldown(): [number, (seconds: number) => void] {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (until === 0) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [until]);
  const remaining = Math.max(0, Math.ceil((until - now) / 1000));
  return [
    remaining,
    (seconds) => {
      const start = Date.now();
      setNow(start);
      setUntil(start + seconds * 1000);
    },
  ];
}
