"use client";

import { AtSign, BadgeCheck, CircleAlert, Mail, MailPlus, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmailCodeForm } from "@/features/auth/components/email-code-form";
import { AuthField, FormAlert, SubmitButton } from "@/features/auth/components/fields";
import { authClient } from "@/features/auth/auth-client";
import {
  describeAuthError,
  RECOVERY_REASON,
  settle,
  type AuthClientError,
} from "@/features/auth/messages";
import { emailSchema } from "@/features/auth/schema";

type AccountSettingsProps = {
  username: string;
  email: string | null;
  emailVerified: boolean;
};

type DialogMode = "add" | "change" | "verify";

export function AccountSettings({ username, email, emailVerified }: AccountSettingsProps) {
  const [mode, setMode] = useState<DialogMode | null>(null);

  return (
    <section className="bg-card flex flex-col gap-5 rounded-2xl p-5 sm:p-6">
      <h2 className="text-base font-semibold">Account</h2>

      <Row icon={AtSign} label="Username">
        <span className="font-medium">@{username}</span>
      </Row>

      <Row
        icon={Mail}
        label="Email"
        action={
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => setMode(!email ? "add" : emailVerified ? "change" : "verify")}
          >
            {!email ? "Add email" : emailVerified ? "Change" : "Verify"}
          </Button>
        }
      >
        {email ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-medium wrap-break-word">{email}</span>
            {emailVerified ? (
              <span className="bg-primary/12 text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium">
                <BadgeCheck className="size-3.5" />
                Verified
              </span>
            ) : (
              <span className="bg-warn/15 text-foreground inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium">
                <CircleAlert className="text-warn size-3.5" />
                Not verified
              </span>
            )}
          </span>
        ) : (
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">No email yet</span>
            <span className="text-muted-foreground text-sm">
              Without one, a forgotten password can&rsquo;t be recovered.
            </span>
          </span>
        )}
      </Row>

      <EmailDialog
        mode={mode}
        currentEmail={email}
        onOpenChange={(open) => {
          if (!open) setMode(null);
        }}
      />
    </section>
  );
}

function Row({
  icon: Icon,
  label,
  action,
  children,
}: {
  icon: LucideIcon;
  label: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-4">
      <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
        <Icon className="size-[18px]" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-muted-foreground text-xs font-medium">{label}</span>
        {children}
      </div>
      {action}
    </div>
  );
}

const TITLES: Record<DialogMode, { title: string; description: string }> = {
  add: { title: "Add your email", description: RECOVERY_REASON },
  change: {
    title: "Change your email",
    description:
      "We'll send a code to the new address. Your current one stays until it's verified.",
  },
  verify: {
    title: "Verify your email",
    description: "We'll send a 6-digit code to prove the address is yours.",
  },
};

function EmailDialog({
  mode,
  currentEmail,
  onOpenChange,
}: {
  mode: DialogMode | null;
  currentEmail: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const shown = mode ?? "add";
  return (
    <Dialog open={mode !== null} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 rounded-3xl p-6 sm:max-w-md sm:p-8">
        <DialogHeader className="gap-2">
          <span className="bg-primary/12 text-primary mb-1 flex size-12 items-center justify-center rounded-2xl">
            <MailPlus className="size-5" />
          </span>
          <DialogTitle className="text-2xl font-semibold tracking-tight">
            {TITLES[shown].title}
          </DialogTitle>
          <DialogDescription className="text-[0.9375rem]">
            {TITLES[shown].description}
          </DialogDescription>
        </DialogHeader>
        {/* Keyed so each opening starts from the first step. */}
        {mode && (
          <EmailFlow
            key={mode}
            mode={mode}
            currentEmail={currentEmail}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EmailFlow({
  mode,
  currentEmail,
  onDone,
}: {
  mode: DialogMode;
  currentEmail: string | null;
  onDone: () => void;
}) {
  const router = useRouter();
  const verifyingCurrent = mode === "verify" && currentEmail !== null;
  const [target, setTarget] = useState<{ email: string; sent: boolean } | null>(null);
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const parsed = emailSchema.safeParse(verifyingCurrent ? currentEmail : value);

  async function request(email: string): Promise<AuthClientError | null> {
    const { error } = await settle(
      verifyingCurrent
        ? authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" })
        : authClient.emailOtp.requestEmailChange({ newEmail: email }),
    );
    return error;
  }

  async function verify(email: string, otp: string): Promise<AuthClientError | null> {
    if (verifyingCurrent)
      return (await settle(authClient.emailOtp.verifyEmail({ email, otp }))).error;
    return (await settle(authClient.emailOtp.changeEmail({ newEmail: email, otp }))).error;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    if (!parsed.success) return;
    if (parsed.data.toLowerCase() === currentEmail?.toLowerCase() && !verifyingCurrent) {
      setFormError("That's already your email.");
      return;
    }
    setPending(true);
    setFormError(null);
    const error = await request(parsed.data);
    setPending(false);
    if (error) {
      setFormError(describeAuthError(error, "We couldn't send a code just now. Try again."));
      return;
    }
    setTarget({ email: parsed.data, sent: true });
  }

  if (target) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground -mt-2 text-sm">
          Code sent to{" "}
          <span className="text-foreground font-medium wrap-break-word">{target.email}</span>.
        </p>
        <EmailCodeForm
          email={target.email}
          sent={target.sent}
          verify={(otp) => verify(target.email, otp)}
          resend={() => request(target.email)}
          onVerified={() => {
            toast.success("Email verified");
            onDone();
            router.refresh();
          }}
        />
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      {verifyingCurrent ? (
        <p className="bg-muted rounded-2xl px-4 py-3 font-medium wrap-break-word">{currentEmail}</p>
      ) : (
        <AuthField
          id="new-email"
          label={mode === "change" ? "New email" : "Email"}
          type="email"
          inputMode="email"
          icon={Mail}
          autoComplete="email"
          autoFocus
          value={value}
          error={submitted ? parsed.error?.issues[0]?.message : undefined}
          onChange={(next) => {
            setValue(next);
            setFormError(null);
          }}
        />
      )}
      {formError && <FormAlert>{formError}</FormAlert>}
      <SubmitButton pending={pending} pendingLabel="Sending code…">
        Send code
      </SubmitButton>
    </form>
  );
}
