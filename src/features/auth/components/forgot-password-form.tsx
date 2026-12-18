"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { StepHeading } from "@/features/auth/components/auth-chrome";
import {
  AuthField,
  CodeInput,
  FormAlert,
  PasswordField,
  PasswordStrength,
  SubmitButton,
  useCooldown,
} from "@/features/auth/components/fields";
import { authClient } from "@/features/auth/auth-client";
import { describeAuthError, settle } from "@/features/auth/messages";
import { SIGN_IN_PATH } from "@/features/auth/paths";
import { emailSchema, resetPasswordSchema } from "@/features/auth/schema";
import { collectFieldErrors } from "@/lib/action-result";

type ResetField = "code" | "password" | "confirmPassword";

function BackToSignIn() {
  return (
    <p className="text-muted-foreground text-sm">
      Remembered it?{" "}
      <Link
        href={SIGN_IN_PATH}
        className="text-foreground decoration-lime font-medium underline underline-offset-4 hover:decoration-2"
      >
        Back to sign in
      </Link>
    </p>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState<string | null>(null);
  return email ? (
    <ResetStep email={email} onChangeEmail={() => setEmail(null)} />
  ) : (
    <EmailStep onSent={setEmail} />
  );
}

function EmailStep({ onSent }: { onSent: (email: string) => void }) {
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const parsed = emailSchema.safeParse(value);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    if (!parsed.success) return;
    setPending(true);
    setFormError(null);
    const { error } = await settle(
      authClient.emailOtp.requestPasswordReset({ email: parsed.data }),
    );
    setPending(false);
    if (error) {
      setFormError(describeAuthError(error, "We couldn't send a code just now. Try again."));
      return;
    }
    onSent(parsed.data);
  }

  return (
    <div className="stagger-in flex flex-col gap-7">
      <p className="text-muted-foreground -mt-2 text-center text-[1.0625rem] leading-relaxed text-pretty sm:text-[1.125rem]">
        Enter the email on your account and we&rsquo;ll send a code to choose a new one.
      </p>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <AuthField
          id="email"
          index={1}
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoFocus
          value={value}
          error={submitted ? parsed.error?.issues[0]?.message : undefined}
          onChange={(next) => {
            setValue(next);
            setFormError(null);
          }}
        />
        {formError && <FormAlert>{formError}</FormAlert>}
        <SubmitButton pending={pending} pendingLabel="Sending code…">
          Send code
        </SubmitButton>
      </form>
      <p className="text-muted-foreground border-rule -mt-1 border-l-2 pl-4 text-sm">
        No email on your account? Without one it can&rsquo;t be recovered, so add one in Settings
        once you&rsquo;re back in.
      </p>
      <BackToSignIn />
    </div>
  );
}

function ResetStep({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<ResetField, string>>({
    code: "",
    password: "",
    confirmPassword: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [cooldown, startCooldown] = useCooldown();

  const parsed = resetPasswordSchema.safeParse(values);
  const errors = parsed.success ? {} : collectFieldErrors(parsed.error);
  const shown = (field: ResetField) => (submitted ? errors[field] : undefined);

  function change(field: ResetField, value: string) {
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
    const { error } = await settle(
      authClient.emailOtp.resetPassword({
        email,
        otp: parsed.data.code,
        password: parsed.data.password,
      }),
    );
    if (!error) {
      toast.success("Password changed. Sign in with your new password.");
      router.push(SIGN_IN_PATH);
      return;
    }
    setFormError(describeAuthError(error, "We couldn't change your password. Try again."));
    setPending(false);
  }

  async function resend() {
    setNotice(null);
    const { error } = await settle(authClient.emailOtp.requestPasswordReset({ email }));
    if (error) {
      setFormError(describeAuthError(error, "We couldn't send a code just now. Try again."));
      return;
    }
    change("code", "");
    setNotice(`A new code is on its way to ${email}.`);
    startCooldown(30);
  }

  return (
    <div className="stagger-in flex flex-col gap-7">
      <StepHeading eyebrow="Step 2 of 2" title="Choose a new password">
        If <span className="text-foreground font-medium wrap-break-word">{email}</span> is on an
        account, a 6-digit code is on its way to it.
      </StepHeading>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <CodeInput
          id="code"
          index={1}
          value={values.code}
          onChange={(value) => change("code", value)}
          error={shown("code")}
          autoFocus
        />
        <PasswordField
          id="password"
          index={2}
          label="New password"
          autoComplete="new-password"
          value={values.password}
          error={shown("password")}
          onChange={(value) => change("password", value)}
          labelAside={<PasswordStrength password={values.password} />}
        />
        <PasswordField
          id="confirmPassword"
          index={3}
          matched={
            values.confirmPassword !== "" &&
            values.confirmPassword === values.password &&
            errors.password === undefined
          }
          label="Confirm new password"
          autoComplete="new-password"
          value={values.confirmPassword}
          error={shown("confirmPassword")}
          onChange={(value) => change("confirmPassword", value)}
        />
        {formError && <FormAlert>{formError}</FormAlert>}
        <SubmitButton pending={pending} pendingLabel="Saving…">
          Change password
        </SubmitButton>
        {notice && (
          <p aria-live="polite" className="text-foreground -mt-1 text-sm font-medium">
            {notice}
          </p>
        )}
        <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
          <span>
            Didn&rsquo;t get it?{" "}
            <button
              type="button"
              onClick={resend}
              disabled={cooldown > 0}
              className="text-foreground font-medium underline-offset-4 hover:underline disabled:no-underline disabled:opacity-60"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </span>
          <button
            type="button"
            onClick={onChangeEmail}
            className="hover:text-foreground font-medium underline-offset-4 hover:underline"
          >
            Use another email
          </button>
        </div>
      </form>
      <BackToSignIn />
    </div>
  );
}
