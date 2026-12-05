"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { authClient } from "@/features/auth/auth-client";
import { APP_HOME, SIGN_IN_PATH, SIGN_UP_PATH } from "@/features/auth/paths";
import { signInSchema, signUpSchema } from "@/features/auth/schema";

type Mode = "sign-in" | "sign-up";
type FieldName = "name" | "email" | "password";
type FieldErrors = Partial<Record<FieldName, string>>;

type AuthFormProps = {
  mode: Mode;
  nextPath: string;
  googleEnabled: boolean;
};

const copy = {
  "sign-in": {
    submit: "Sign in",
    pending: "Signing in…",
    failure: "Email or password is incorrect.",
    switchPrompt: "New here?",
    switchLabel: "Create an account",
    switchPath: SIGN_UP_PATH,
  },
  "sign-up": {
    submit: "Create account",
    pending: "Creating account…",
    failure: "We could not create your account. Try again.",
    switchPrompt: "Already have an account?",
    switchLabel: "Sign in",
    switchPath: SIGN_IN_PATH,
  },
} as const;

function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if ((field === "name" || field === "email" || field === "password") && !errors[field]) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export function AuthForm({ mode, nextPath, googleEnabled }: AuthFormProps) {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const text = copy[mode];
  const switchHref =
    nextPath === APP_HOME
      ? text.switchPath
      : `${text.switchPath}?next=${encodeURIComponent(nextPath)}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setFormError(null);

    const failureMessage = await (async () => {
      if (mode === "sign-up") {
        const parsed = signUpSchema.safeParse(values);
        if (!parsed.success) return toFieldErrors(parsed.error);
        const { error } = await authClient.signUp.email(parsed.data);
        if (!error) return null;
        return error.code === "USER_ALREADY_EXISTS" || error.status === 422
          ? "An account with this email already exists. Sign in instead."
          : text.failure;
      }
      const parsed = signInSchema.safeParse(values);
      if (!parsed.success) return toFieldErrors(parsed.error);
      const { error } = await authClient.signIn.email(parsed.data);
      if (!error) return null;
      return error.status === 429
        ? "Too many attempts. Wait a minute and try again."
        : text.failure;
    })().catch(() => "Something went wrong. Check your connection and try again.");

    if (failureMessage === null) {
      router.push(nextPath);
      router.refresh();
      return;
    }
    if (typeof failureMessage === "string") {
      setFieldErrors({});
      setFormError(failureMessage);
    } else {
      setFieldErrors(failureMessage);
    }
    setPending(false);
  }

  async function continueWithGoogle() {
    setPending(true);
    setFormError(null);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: nextPath });
    if (error) {
      setFormError("Google sign-in is unavailable right now. Try again.");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {googleEnabled && (
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={pending}
            onClick={continueWithGoogle}
          >
            Continue with Google
          </Button>
          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-muted-foreground text-xs">or</span>
            <Separator className="flex-1" />
          </div>
        </>
      )}

      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          setPending(true);
          void submit(event);
        }}
      >
        {mode === "sign-up" && (
          <Field
            name="name"
            label="Name"
            type="text"
            autoComplete="name"
            error={fieldErrors.name}
          />
        )}
        <Field
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          error={fieldErrors.email}
        />
        <Field
          name="password"
          label="Password"
          type="password"
          autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
          error={fieldErrors.password}
        />

        {formError && (
          <p role="alert" className="text-destructive text-sm">
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" disabled={pending}>
          {pending ? text.pending : text.submit}
        </Button>
      </form>

      <p className="text-muted-foreground text-center text-sm">
        {text.switchPrompt}{" "}
        <Link
          href={switchHref}
          className="text-foreground font-medium underline-offset-4 hover:underline"
        >
          {text.switchLabel}
        </Link>
      </p>
    </div>
  );
}

type FieldProps = {
  name: FieldName;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  error: string | undefined;
};

function Field({ name, label, type, autoComplete, error }: FieldProps) {
  const errorId = `${name}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && (
        <p id={errorId} className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
