"use client";

import { Mail, MailCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AuthHeading,
  AuthTabs,
  GoogleButton,
  HeadingIcon,
  OrDivider,
} from "@/features/auth/components/auth-chrome";
import { EmailCodeForm } from "@/features/auth/components/email-code-form";
import {
  AuthField,
  FormAlert,
  OptionalTag,
  PasswordField,
  PasswordStrength,
  SubmitButton,
  UsernameField,
  useUsernameAvailability,
} from "@/features/auth/components/fields";
import { authClient } from "@/features/auth/auth-client";
import { describeAuthError, RECOVERY_REASON, settle } from "@/features/auth/messages";
import { createPlaceholderEmail } from "@/features/auth/placeholder-email";
import { signUpSchema } from "@/features/auth/schema";
import { collectFieldErrors } from "@/lib/action-result";

type Field = "username" | "email" | "password" | "confirmPassword";

const EMPTY: Record<Field, string> = { username: "", email: "", password: "", confirmPassword: "" };

export function SignUpForm({
  nextPath,
  googleEnabled,
}: {
  nextPath: string;
  googleEnabled: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY);
  // A field shows its mistake once it has been left with something in it, or once the form has
  // been sent. Leaving an empty field says nothing: that is often just a click on a link.
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [verifying, setVerifying] = useState<{ email: string; sent: boolean } | null>(null);
  const availability = useUsernameAvailability(values.username);

  const parsed = signUpSchema.safeParse(values);
  const errors = parsed.success ? {} : collectFieldErrors(parsed.error);
  const shown = (field: Field) =>
    submitted || (touched[field] && values[field] !== "") ? errors[field] : undefined;
  const leave = (field: Field) => () => setTouched((current) => ({ ...current, [field]: true }));

  function change(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setFormError(null);
  }

  function enterApp() {
    router.push(nextPath);
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    if (!parsed.success || availability === "taken") return;

    setPending(true);
    setFormError(null);
    const { username, email, password } = parsed.data;
    const { error } = await settle(
      authClient.signUp.email({
        // The server swaps in its own placeholder; an address only joins the account once verified.
        email: createPlaceholderEmail(),
        name: username,
        username,
        displayUsername: username,
        password,
      }),
    );
    if (error) {
      setFormError(describeAuthError(error, "We couldn't create your account. Try again."));
      setPending(false);
      return;
    }
    if (!email) {
      enterApp();
      return;
    }
    const request = await settle(authClient.emailOtp.requestEmailChange({ newEmail: email }));
    setVerifying({ email, sent: !request.error });
    setPending(false);
  }

  if (verifying) {
    const { email, sent } = verifying;
    return (
      <div className="flex flex-col gap-8">
        <AuthHeading
          title="Check your inbox"
          icon={
            <HeadingIcon>
              <MailCheck />
            </HeadingIcon>
          }
        >
          Your account is ready. Enter the 6-digit code we sent to{" "}
          <span className="text-foreground font-medium wrap-break-word">{email}</span> so you can
          always get back in.
        </AuthHeading>
        <EmailCodeForm
          email={email}
          sent={sent}
          verify={async (otp) =>
            (await settle(authClient.emailOtp.changeEmail({ newEmail: email, otp }))).error
          }
          resend={async () =>
            (await settle(authClient.emailOtp.requestEmailChange({ newEmail: email }))).error
          }
          onVerified={() => {
            toast.success("Email verified");
            enterApp();
          }}
          aside={
            <button
              type="button"
              onClick={enterApp}
              className="text-muted-foreground hover:text-foreground font-medium underline-offset-4 hover:underline"
            >
              Skip for now
            </button>
          }
        />
        <p className="text-muted-foreground -mt-2 text-sm">
          Skipping is fine: you can add an email any time in Settings.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthTabs current="sign-up" nextPath={nextPath} />
      <AuthHeading title="Start your streak">
        A username and a password is all it takes. Your first habit is a minute away.
      </AuthHeading>

      <div className="flex flex-col gap-6">
        {googleEnabled && (
          <>
            <GoogleButton
              nextPath={nextPath}
              label="Sign up with Google"
              disabled={pending}
              onError={setFormError}
            />
            <OrDivider>or pick a username</OrDivider>
          </>
        )}

        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <UsernameField
            id="username"
            label="Username"
            autoFocus
            value={values.username}
            availability={availability}
            error={shown("username")}
            onChange={(value) => change("username", value)}
            onBlur={leave("username")}
          />
          <AuthField
            id="email"
            label="Email"
            type="email"
            inputMode="email"
            icon={Mail}
            autoComplete="email"
            value={values.email}
            error={shown("email")}
            onChange={(value) => change("email", value)}
            onBlur={leave("email")}
            labelAside={<OptionalTag reason={RECOVERY_REASON} />}
          />
          <PasswordField
            id="password"
            label="Password"
            autoComplete="new-password"
            value={values.password}
            error={shown("password")}
            onChange={(value) => change("password", value)}
            onBlur={leave("password")}
          />
          <PasswordStrength password={values.password} />
          <PasswordField
            id="confirmPassword"
            label="Confirm password"
            autoComplete="new-password"
            value={values.confirmPassword}
            error={shown("confirmPassword")}
            onChange={(value) => change("confirmPassword", value)}
            onBlur={leave("confirmPassword")}
          />

          {formError && <FormAlert>{formError}</FormAlert>}

          <SubmitButton pending={pending} pendingLabel="Creating account…">
            Create account
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
