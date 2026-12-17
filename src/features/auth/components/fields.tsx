"use client";

import {
  AlertCircle,
  ArrowRight,
  AtSign,
  Check,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  icon: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  /** Shown under the input while there is no error. */
  hint?: ReactNode;
  /** Sits beside the label, such as an "optional" tag or a "Forgot password?" link. */
  labelAside?: ReactNode;
  /** Sits at the right-hand end of the input. */
  trailing?: ReactNode;
  type?: "text" | "email" | "password";
  autoComplete: string;
  autoFocus?: boolean;
  inputMode?: "text" | "email";
};

export function AuthField({
  id,
  label,
  icon: Icon,
  value,
  onChange,
  onBlur,
  error,
  hint,
  labelAside,
  trailing,
  type = "text",
  autoComplete,
  autoFocus,
  inputMode,
}: FieldProps) {
  const messageId = `${id}-message`;
  const message = error ?? hint;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-6 items-center justify-between gap-3">
        <Label htmlFor={id} className="text-[0.9375rem] font-medium">
          {label}
        </Label>
        {labelAside}
      </div>
      <div className="group/field relative">
        <Icon
          aria-hidden
          className="text-muted-foreground group-focus-within/field:text-primary pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 transition-colors"
        />
        <Input
          id={id}
          name={id}
          type={type}
          value={value}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          inputMode={inputMode}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            "bg-card dark:bg-card h-[3.25rem] rounded-2xl pl-11 text-base md:text-base",
            trailing ? "pr-12" : "pr-4",
          )}
        />
        {trailing}
      </div>
      {message && (
        <p
          id={messageId}
          className={cn("text-sm", error ? "text-destructive" : "text-muted-foreground")}
        >
          {message}
        </p>
      )}
    </div>
  );
}

export function PasswordField(props: Omit<FieldProps, "type" | "trailing" | "icon">) {
  const [visible, setVisible] = useState(false);
  return (
    <AuthField
      {...props}
      icon={Lock}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-pressed={visible}
          title={visible ? "Hide" : "Show"}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-2xl outline-none focus-visible:ring-3"
        >
          {visible ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          <span className="sr-only">
            {visible ? "Hide" : "Show"} {props.label.toLowerCase()}
          </span>
        </button>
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
}: Omit<FieldProps, "type" | "trailing" | "icon" | "hint" | "autoComplete"> & {
  availability: Availability;
}) {
  const shownError = error ?? (availability === "taken" ? "That username is taken" : undefined);
  const hint =
    availability === "available" ? (
      <span className="text-primary font-medium">@{props.value.trim()} is available</span>
    ) : (
      `${USERNAME_MIN_LENGTH}–${USERNAME_MAX_LENGTH} characters: letters, numbers, _ and .`
    );
  const status: Record<Availability, ReactNode> = {
    idle: null,
    unknown: null,
    checking: <Loader2 className="text-muted-foreground size-[18px] animate-spin" />,
    available: (
      <span className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-full">
        <Check className="size-3.5" strokeWidth={3} />
      </span>
    ),
    taken: (
      <span className="bg-destructive flex size-6 items-center justify-center rounded-full text-white">
        <X className="size-3.5" strokeWidth={3} />
      </span>
    ),
  };
  return (
    <AuthField
      {...props}
      icon={AtSign}
      autoComplete="username"
      error={shownError}
      hint={hint}
      trailing={
        status[availability] && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 flex w-12 items-center justify-center"
          >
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
          className="bg-muted text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 inline-flex items-center gap-1 rounded-full py-0.5 pr-1.5 pl-2.5 text-xs font-medium outline-none focus-visible:ring-3"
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
  { label: "At least 8 characters", tone: "" },
  { label: "Weak", tone: "bg-warn" },
  { label: "Okay", tone: "bg-heat-2" },
  { label: "Good", tone: "bg-heat-3" },
  { label: "Strong", tone: "bg-primary" },
] as const;

/** Four cells that fill like a week on the grid as the password gets harder to guess. */
export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const score = scorePassword(password);
  const { label, tone } = STRENGTH[score];
  return (
    <div className="-mt-1 flex items-center gap-3" aria-live="polite">
      <span className="grid flex-1 grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn(
              "h-1.5 rounded-full transition-colors duration-300",
              step <= score ? tone : "bg-muted",
            )}
          />
        ))}
      </span>
      <span className="text-muted-foreground min-w-12 shrink-0 text-right text-xs font-medium">
        {label}
      </span>
    </div>
  );
}

/** One input behind six cells, so typing, pasting and one-time-code autofill all just work. */
export function CodeInput({
  id,
  value,
  onChange,
  error,
  autoFocus,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoFocus?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, CODE_LENGTH - 1);
  const messageId = `${id}-message`;
  return (
    <div className="flex flex-col gap-2.5">
      <Label htmlFor={id} className="text-[0.9375rem] font-medium">
        Verification code
      </Label>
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
          {Array.from({ length: CODE_LENGTH }, (_, index) => {
            const digit = value[index] ?? "";
            return (
              <span
                key={index}
                data-filled={digit !== "" || undefined}
                data-active={(focused && index === active) || undefined}
                data-invalid={error ? true : undefined}
                className="bg-card ring-input data-filled:bg-primary/12 data-filled:ring-primary/45 data-filled:text-primary data-active:ring-ring data-invalid:ring-destructive/60 flex aspect-square max-h-16 items-center justify-center rounded-2xl text-2xl font-semibold tabular-nums ring-1 transition-all data-active:ring-[2.5px]"
              >
                {digit}
              </span>
            );
          })}
        </div>
      </div>
      {error && (
        <p id={messageId} className="text-destructive text-sm">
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
      className="bg-destructive/10 text-destructive flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function SubmitButton({
  pending,
  children,
  pendingLabel,
}: {
  pending: boolean;
  children: ReactNode;
  pendingLabel: string;
}) {
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending}
      className="group/submit mt-1 h-[3.25rem] w-full rounded-2xl text-base font-semibold"
    >
      {pending ? (
        <>
          <Loader2 className="size-[18px] animate-spin" />
          {pendingLabel}
        </>
      ) : (
        <>
          {children}
          <ArrowRight className="size-[18px] transition-transform group-hover/submit:translate-x-0.5" />
        </>
      )}
    </Button>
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
