"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { authClient } from "@/features/auth/auth-client";
import { settle } from "@/features/auth/messages";
import {
  resolveNextPath,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
  WELCOME_PATH,
  withNextPath,
} from "@/features/auth/paths";
import { cn } from "@/lib/utils";

const subscribeToNothing = () => () => {};

/**
 * Where to go after signing in, read from the address bar. The switch sits in the prerendered part
 * of the page, so it reads the query itself instead of waiting for the server.
 */
function useNextPathFromLocation(): string {
  const search = useSyncExternalStore(
    subscribeToNothing,
    () => window.location.search,
    () => "",
  );
  return resolveNextPath(new URLSearchParams(search).get("next"));
}

/**
 * Sign in and sign up as the two ends of one switch. Each page has its own copy, so the ink block
 * slides in from the side just left behind.
 */
export function ModeSwitch({ current }: { current: "sign-in" | "sign-up" }) {
  const nextPath = useNextPathFromLocation();
  const tabs = [
    { key: "sign-in", label: "Sign in", href: withNextPath(SIGN_IN_PATH, nextPath) },
    { key: "sign-up", label: "Sign up", href: withNextPath(SIGN_UP_PATH, nextPath) },
  ] as const;
  return (
    <nav
      aria-label="Sign in or create an account"
      className="border-ink relative grid grid-cols-2 rounded-[0.95rem] border-[1.5px] p-1"
    >
      <span
        aria-hidden
        className={cn(
          "bg-ink absolute inset-y-1 w-[calc(50%-0.25rem)] rounded-[0.65rem]",
          current === "sign-in"
            ? "animate-knob-from-right left-1"
            : "animate-knob-from-left left-1/2",
        )}
      />
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          replace
          aria-current={tab.key === current ? "page" : undefined}
          className="group/tab text-muted-foreground hover:text-foreground aria-[current=page]:text-paper aria-[current=page]:animate-knob-label focus-visible:ring-ring/50 relative flex h-11 items-center justify-center gap-2.5 rounded-[0.65rem] text-[1.0625rem] font-semibold tracking-[-0.01em] transition-colors outline-none focus-visible:ring-3"
        >
          <span
            aria-hidden
            className="bg-lime size-2 scale-0 rounded-[2px] transition-transform delay-300 duration-300 group-aria-[current=page]/tab:scale-100"
          />
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * The form's way out: its own button, then Google. Stacked with an "or" between them on narrow
 * screens; side by side on wide ones, where the form runs in two columns.
 */
export function FormActions({ submit, google }: { submit: ReactNode; google?: ReactNode }) {
  return (
    <div className="mt-1 flex flex-col gap-5 lg:col-span-2 lg:flex-row lg:items-center lg:gap-4">
      <div className="lg:flex-[1.3]">{submit}</div>
      {google && (
        <>
          <OrDivider className="lg:shrink-0 lg:[&>span]:hidden">or</OrDivider>
          <div className="lg:flex-1">{google}</div>
        </>
      )}
    </div>
  );
}

/** A step inside a page, such as entering the code that was emailed. */
export function StepHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      {eyebrow && (
        <span className="text-muted-foreground font-mono text-[0.6875rem] tracking-[0.16em] uppercase">
          {eyebrow}
        </span>
      )}
      <h2 className="font-display text-[1.875rem] leading-[1.02] font-extrabold tracking-[-0.035em] [font-stretch:88%]">
        {title}
      </h2>
      {children && (
        <p className="text-muted-foreground text-[1.0625rem] leading-relaxed">{children}</p>
      )}
    </div>
  );
}

export function OrDivider({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "text-muted-foreground flex items-center gap-4 font-mono text-[0.6875rem] tracking-[0.16em] uppercase",
        className,
      )}
    >
      <span className="bg-rule h-px flex-1" />
      {children}
      <span className="bg-rule h-px flex-1" />
    </div>
  );
}

export function GoogleButton({
  nextPath,
  label,
  disabled,
  onError,
}: {
  nextPath: string;
  label: string;
  disabled?: boolean;
  onError: (message: string) => void;
}) {
  const [pending, setPending] = useState(false);

  async function start() {
    setPending(true);
    const { error } = await settle(
      authClient.signIn.social({
        provider: "google",
        callbackURL: nextPath,
        // A new Google account goes straight to picking its username.
        newUserCallbackURL: withNextPath(WELCOME_PATH, nextPath),
        errorCallbackURL: withNextPath(SIGN_IN_PATH, nextPath),
      }),
    );
    // On success the browser is already leaving for Google.
    if (error) {
      onError("Google sign-in is unavailable right now. Try again.");
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      disabled={disabled || pending}
      onClick={start}
      className="border-input enabled:hover:border-ink focus-visible:ring-ring/50 flex h-(--field-h) w-full items-center justify-center gap-3 rounded-(--field-radius) border-(length:--field-border) bg-(--field-bg) px-5 text-[1.0625rem] font-medium transition-[border-color,box-shadow,translate] duration-200 outline-none focus-visible:ring-3 enabled:hover:-translate-x-0.5 enabled:hover:-translate-y-0.5 enabled:hover:shadow-[4px_4px_0_0_var(--p-ink)] enabled:active:translate-0 enabled:active:shadow-none disabled:opacity-60"
    >
      <GoogleMark />
      {pending ? "Opening Google…" : label}
    </button>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.44-3.44A11.53 11.53 0 0 0 12 0 12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.88 8.87 4.77 12 4.77z"
      />
    </svg>
  );
}
