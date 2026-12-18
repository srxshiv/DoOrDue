"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FormActions, GoogleButton } from "@/features/auth/components/auth-chrome";
import {
  AuthField,
  FormAlert,
  PasswordField,
  SubmitButton,
} from "@/features/auth/components/fields";
import { authClient } from "@/features/auth/auth-client";
import { describeAuthError, describeOAuthError, settle } from "@/features/auth/messages";
import { FORGOT_PASSWORD_PATH } from "@/features/auth/paths";
import { isEmailIdentifier, signInSchema } from "@/features/auth/schema";
import { collectFieldErrors } from "@/lib/action-result";

type Field = "identifier" | "password";

type SignInFormProps = {
  nextPath: string;
  googleEnabled: boolean;
  /** Set when Google sent the visitor back here with an error. */
  oauthError: string | null;
};

export function SignInForm({ nextPath, googleEnabled, oauthError }: SignInFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<Record<Field, string>>({ identifier: "", password: "" });
  // A field shows its mistake once it has been left with something in it, or once the form has
  // been sent. Leaving an empty field says nothing: that is often just a click on a link.
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(
    oauthError ? describeOAuthError(oauthError) : null,
  );
  const [pending, setPending] = useState(false);

  const parsed = signInSchema.safeParse(values);
  const errors = parsed.success ? {} : collectFieldErrors(parsed.error);
  const shown = (field: Field) =>
    submitted || (touched[field] && values[field] !== "") ? errors[field] : undefined;

  function change(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setFormError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    if (!parsed.success) return;

    setPending(true);
    setFormError(null);
    const { identifier, password } = parsed.data;
    const { error } = await settle(
      isEmailIdentifier(identifier)
        ? authClient.signIn.email({ email: identifier, password })
        : authClient.signIn.username({ username: identifier, password }),
    );
    if (!error) {
      router.push(nextPath);
      router.refresh();
      return;
    }
    setFormError(describeAuthError(error, "We couldn't sign you in. Try again."));
    setPending(false);
  }

  return (
    <form noValidate onSubmit={submit} className="stagger-in grid gap-5 lg:grid-cols-2 lg:gap-x-6">
      <AuthField
        id="identifier"
        index={1}
        label="Username or email"
        autoComplete="username"
        autoFocus
        value={values.identifier}
        error={shown("identifier")}
        onChange={(value) => change("identifier", value)}
        onBlur={() => setTouched((current) => ({ ...current, identifier: true }))}
      />
      <PasswordField
        id="password"
        index={2}
        label="Password"
        autoComplete="current-password"
        value={values.password}
        error={shown("password")}
        onChange={(value) => change("password", value)}
        onBlur={() => setTouched((current) => ({ ...current, password: true }))}
        labelAside={
          <Link
            href={FORGOT_PASSWORD_PATH}
            className="text-muted-foreground hover:text-foreground decoration-lime text-sm font-medium underline-offset-4 hover:underline hover:decoration-2"
          >
            Forgot password?
          </Link>
        }
      />

      {formError && (
        <div className="lg:col-span-2">
          <FormAlert>{formError}</FormAlert>
        </div>
      )}

      <FormActions
        submit={
          <SubmitButton pending={pending} pendingLabel="Signing in…" className="mt-0">
            Sign in
          </SubmitButton>
        }
        google={
          googleEnabled && (
            <GoogleButton
              nextPath={nextPath}
              label="Continue with Google"
              disabled={pending}
              onError={setFormError}
            />
          )
        }
      />
    </form>
  );
}
