"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AuthHeading,
  AuthTabs,
  GoogleButton,
  OrDivider,
} from "@/features/auth/components/auth-chrome";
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
    <div className="flex flex-col gap-8">
      <AuthTabs current="sign-in" nextPath={nextPath} />
      <AuthHeading title="Welcome back">
        Your grid is waiting. Sign in and tick off today.
      </AuthHeading>

      <div className="flex flex-col gap-6">
        {googleEnabled && (
          <>
            <GoogleButton
              nextPath={nextPath}
              label="Continue with Google"
              disabled={pending}
              onError={setFormError}
            />
            <OrDivider>or with your username</OrDivider>
          </>
        )}

        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <AuthField
            id="identifier"
            label="Username or email"
            icon={UserRound}
            autoComplete="username"
            autoFocus
            value={values.identifier}
            error={shown("identifier")}
            onChange={(value) => change("identifier", value)}
            onBlur={() => setTouched((current) => ({ ...current, identifier: true }))}
          />
          <PasswordField
            id="password"
            label="Password"
            autoComplete="current-password"
            value={values.password}
            error={shown("password")}
            onChange={(value) => change("password", value)}
            onBlur={() => setTouched((current) => ({ ...current, password: true }))}
            labelAside={
              <Link
                href={FORGOT_PASSWORD_PATH}
                className="text-muted-foreground hover:text-foreground text-sm font-medium underline-offset-4 hover:underline"
              >
                Forgot password?
              </Link>
            }
          />

          {formError && <FormAlert>{formError}</FormAlert>}

          <SubmitButton pending={pending} pendingLabel="Signing in…">
            Sign in
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
