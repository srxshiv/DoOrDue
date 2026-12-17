"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/auth-client";
import { settle } from "@/features/auth/messages";
import { SIGN_IN_PATH, SIGN_UP_PATH, WELCOME_PATH, withNextPath } from "@/features/auth/paths";

/** Sign in and sign up as two halves of one switch. */
export function AuthTabs({
  current,
  nextPath,
}: {
  current: "sign-in" | "sign-up";
  nextPath: string;
}) {
  const tabs = [
    { key: "sign-in", label: "Sign in", href: withNextPath(SIGN_IN_PATH, nextPath) },
    { key: "sign-up", label: "Create account", href: withNextPath(SIGN_UP_PATH, nextPath) },
  ] as const;
  return (
    <nav aria-label="Account" className="bg-muted grid grid-cols-2 gap-1 rounded-2xl p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          replace
          aria-current={tab.key === current ? "page" : undefined}
          className="text-muted-foreground hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:ring-border focus-visible:ring-ring/50 flex h-11 items-center justify-center rounded-xl text-[0.9375rem] font-medium transition-colors outline-none focus-visible:ring-3 aria-[current=page]:shadow-sm aria-[current=page]:ring-1 dark:aria-[current=page]:bg-white/10"
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

export function AuthHeading({
  title,
  children,
  icon,
}: {
  title: string;
  children?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="motion-safe:animate-rise flex flex-col gap-3">
      {icon}
      <h1 className="text-[2.25rem] leading-[1.08] font-semibold tracking-[-0.03em] sm:text-[2.75rem]">
        {title}
      </h1>
      {children && (
        <p className="text-muted-foreground text-[1.0625rem] leading-relaxed">{children}</p>
      )}
    </div>
  );
}

export function HeadingIcon({ children }: { children: ReactNode }) {
  return (
    <span className="bg-primary/12 text-primary mb-1 flex size-14 items-center justify-center rounded-2xl [&_svg]:size-6">
      {children}
    </span>
  );
}

export function OrDivider({ children }: { children: ReactNode }) {
  return (
    <div className="text-muted-foreground flex items-center gap-4 text-sm">
      <span className="bg-border h-px flex-1" />
      {children}
      <span className="bg-border h-px flex-1" />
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
    <Button
      type="button"
      variant="outline"
      size="lg"
      disabled={disabled || pending}
      onClick={start}
      className="bg-card dark:bg-card hover:bg-accent h-[3.25rem] w-full gap-3 rounded-2xl text-base font-medium"
    >
      <GoogleMark />
      {pending ? "Opening Google…" : label}
    </Button>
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
