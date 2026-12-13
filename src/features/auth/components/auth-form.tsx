"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/features/auth/auth-client";
import { APP_HOME, SIGN_IN_PATH, SIGN_UP_PATH } from "@/features/auth/paths";
import { nameFromEmail, signInSchema, signUpSchema } from "@/features/auth/schema";

type Mode = "sign-in" | "sign-up";
type FieldName = "email" | "password" | "confirmPassword";
type Values = Record<FieldName, string>;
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
    switchPrompt: "Have an account?",
    switchLabel: "Sign in",
    switchPath: SIGN_IN_PATH,
  },
} as const;

function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (
      (field === "email" || field === "password" || field === "confirmPassword") &&
      !errors[field]
    ) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

function validate(mode: Mode, values: Values): FieldErrors {
  const parsed =
    mode === "sign-up" ? signUpSchema.safeParse(values) : signInSchema.safeParse(values);
  return parsed.success ? {} : toFieldErrors(parsed.error);
}

export function AuthForm({ mode, nextPath, googleEnabled }: AuthFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<Values>({ email: "", password: "", confirmPassword: "" });
  // A field shows its mistake once it has been left, or once the form has been sent.
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const text = copy[mode];
  const switchHref =
    nextPath === APP_HOME
      ? text.switchPath
      : `${text.switchPath}?next=${encodeURIComponent(nextPath)}`;

  const errors = validate(mode, values);
  const shown = (field: FieldName) => (submitted || touched[field] ? errors[field] : undefined);

  function change(field: FieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setFormError(null);
  }

  async function send(): Promise<string | null> {
    if (mode === "sign-up") {
      const { error } = await authClient.signUp.email({
        email: values.email,
        password: values.password,
        name: nameFromEmail(values.email),
      });
      if (!error) return null;
      return error.code === "USER_ALREADY_EXISTS" || error.status === 422
        ? "An account with this email already exists. Sign in instead."
        : text.failure;
    }
    const { error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    });
    if (!error) return null;
    return error.status === 429 ? "Too many attempts. Wait a minute and try again." : text.failure;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;

    setPending(true);
    setFormError(null);
    const failure = await send().catch(
      () => "Something went wrong. Check your connection and try again.",
    );
    if (failure === null) {
      router.push(nextPath);
      router.refresh();
      return;
    }
    setFormError(failure);
    setPending(false);
  }

  async function continueWithGoogle() {
    setPending(true);
    setFormError(null);
    const { error } = await authClient.signIn
      .social({ provider: "google", callbackURL: nextPath })
      .catch(() => ({ error: true }));
    if (error) {
      setFormError("Google sign-in is unavailable right now. Try again.");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {googleEnabled && (
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-11 rounded-xl text-[0.9375rem]"
            disabled={pending}
            onClick={continueWithGoogle}
          >
            <GoogleMark />
            Continue with Google
          </Button>
          <div className="text-muted-foreground flex items-center gap-3 text-xs">
            <span className="bg-border h-px flex-1" />
            or
            <span className="bg-border h-px flex-1" />
          </div>
        </>
      )}

      <form noValidate className="flex flex-col gap-4" onSubmit={submit}>
        <Field
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          error={shown("email")}
          onChange={change}
          onBlur={() => setTouched((current) => ({ ...current, email: true }))}
        />
        <PasswordField
          name="password"
          label="Password"
          autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
          value={values.password}
          error={shown("password")}
          onChange={change}
          onBlur={() => setTouched((current) => ({ ...current, password: true }))}
        />
        {mode === "sign-up" && (
          <PasswordField
            name="confirmPassword"
            label="Confirm password"
            autoComplete="new-password"
            value={values.confirmPassword}
            error={shown("confirmPassword")}
            onChange={change}
            onBlur={() => setTouched((current) => ({ ...current, confirmPassword: true }))}
          />
        )}

        {formError && (
          <p role="alert" className="text-destructive text-sm">
            {formError}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          className="mt-1 h-11 rounded-xl text-[0.9375rem]"
          disabled={pending}
        >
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
  type: "email" | "password" | "text";
  autoComplete: string;
  value: string;
  error: string | undefined;
  onChange: (field: FieldName, value: string) => void;
  onBlur: () => void;
  /** Sits at the right-hand end of the input. */
  trailing?: ReactNode;
};

function Field({
  name,
  label,
  type,
  autoComplete,
  value,
  error,
  onChange,
  onBlur,
  trailing,
}: FieldProps) {
  const errorId = `${name}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <div className="relative">
        <Input
          id={name}
          name={name}
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(name, event.target.value)}
          onBlur={onBlur}
          className={trailing ? "h-11 rounded-xl pr-11" : "h-11 rounded-xl"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        {trailing}
      </div>
      {error && (
        <p id={errorId} className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

function PasswordField(props: Omit<FieldProps, "type" | "trailing">) {
  const [visible, setVisible] = useState(false);
  return (
    <Field
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-pressed={visible}
          title={visible ? "Hide" : "Show"}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl outline-none focus-visible:ring-3"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          <span className="sr-only">
            {visible ? "Hide" : "Show"} {props.label.toLowerCase()}
          </span>
        </button>
      }
    />
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-[18px]">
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
