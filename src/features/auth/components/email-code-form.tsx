"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { CodeInput, FormAlert, SubmitButton, useCooldown } from "@/features/auth/components/fields";
import { describeAuthError, type AuthClientError } from "@/features/auth/messages";
import { CODE_LENGTH, codeSchema } from "@/features/auth/schema";

const RESEND_AFTER_SECONDS = 30;

type EmailCodeFormProps = {
  email: string;
  /** Whether the first code went out. */
  sent: boolean;
  verify: (code: string) => Promise<AuthClientError | null>;
  resend: () => Promise<AuthClientError | null>;
  onVerified: () => void;
  submitLabel?: string;
  /** Beside "Resend code", such as a way to skip this step. */
  aside?: ReactNode;
};

/** Six cells for the code, sent off as soon as the last digit is in. */
export function EmailCodeForm({
  email,
  sent,
  verify,
  resend,
  onVerified,
  submitLabel = "Verify email",
  aside,
}: EmailCodeFormProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<{ tone: "info" | "error"; text: string } | null>(
    sent
      ? null
      : { tone: "error", text: "We couldn't send a code just now. Try sending it again." },
  );
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, startCooldown] = useCooldown();

  async function check(value: string) {
    const parsed = codeSchema.safeParse(value);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setPending(true);
    setError(undefined);
    const failure = await verify(parsed.data);
    if (!failure) {
      onVerified();
      return;
    }
    setError(describeAuthError(failure, "We couldn't verify that code. Try again."));
    if (failure.code === "OTP_EXPIRED" || failure.code === "TOO_MANY_ATTEMPTS") setCode("");
    setPending(false);
  }

  function change(value: string) {
    setCode(value);
    setError(undefined);
    if (value.length === CODE_LENGTH && !pending) void check(value);
  }

  async function sendAgain() {
    setResending(true);
    setError(undefined);
    const failure = await resend();
    setResending(false);
    if (failure) {
      setNotice({
        tone: "error",
        text: describeAuthError(
          failure,
          "We couldn't send a code just now. Try again in a moment.",
        ),
      });
      return;
    }
    setCode("");
    setNotice({ tone: "info", text: `A new code is on its way to ${email}.` });
    startCooldown(RESEND_AFTER_SECONDS);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending) void check(code);
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      {notice?.tone === "error" && <FormAlert>{notice.text}</FormAlert>}
      <CodeInput id="code" value={code} onChange={change} error={error} autoFocus />
      <SubmitButton pending={pending} pendingLabel="Verifying…">
        {submitLabel}
      </SubmitButton>
      <p aria-live="polite" className="text-foreground -mt-1 text-sm font-medium empty:hidden">
        {notice?.tone === "info" ? notice.text : ""}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <span className="text-muted-foreground">
          Didn&rsquo;t get it?{" "}
          <button
            type="button"
            onClick={sendAgain}
            disabled={resending || cooldown > 0}
            className="text-foreground font-medium underline-offset-4 hover:underline disabled:no-underline disabled:opacity-60"
          >
            {resending ? "Sending…" : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
        </span>
        {aside}
      </div>
    </form>
  );
}
