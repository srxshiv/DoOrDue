"use client";

import { AtSign } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthHeading, HeadingIcon } from "@/features/auth/components/auth-chrome";
import {
  FormAlert,
  SubmitButton,
  UsernameField,
  useUsernameAvailability,
} from "@/features/auth/components/fields";
import { authClient } from "@/features/auth/auth-client";
import { describeAuthError, settle } from "@/features/auth/messages";
import { SIGN_IN_PATH } from "@/features/auth/paths";
import { usernameSchema } from "@/features/auth/schema";

type ChooseUsernameFormProps = {
  nextPath: string;
  suggestion: string;
  firstName: string;
  signedInAs: string | null;
};

export function ChooseUsernameForm({
  nextPath,
  suggestion,
  firstName,
  signedInAs,
}: ChooseUsernameFormProps) {
  const router = useRouter();
  const [username, setUsername] = useState(suggestion);
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [signingOut, startSignOut] = useTransition();
  const availability = useUsernameAvailability(username);

  const parsed = usernameSchema.safeParse(username);
  const error =
    submitted || (touched && username !== "") ? parsed.error?.issues[0]?.message : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    if (!parsed.success || availability === "taken") return;

    setPending(true);
    setFormError(null);
    const { error: failure } = await settle(
      authClient.updateUser({ username: parsed.data, displayUsername: parsed.data }),
    );
    if (!failure) {
      router.push(nextPath);
      router.refresh();
      return;
    }
    setFormError(describeAuthError(failure, "We couldn't save that username. Try again."));
    setPending(false);
  }

  function signOut() {
    startSignOut(async () => {
      const { error: failure } = await settle(authClient.signOut());
      if (failure) {
        toast.error("Could not sign out. Try again.");
        return;
      }
      router.push(SIGN_IN_PATH);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthHeading
        title="Pick your username"
        icon={
          <HeadingIcon>
            <AtSign />
          </HeadingIcon>
        }
      >
        {firstName ? `Welcome, ${firstName}. ` : "Welcome. "}
        One last step: this is how you&rsquo;ll sign in, and no one else can have it.
      </AuthHeading>

      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <UsernameField
          id="username"
          label="Username"
          autoFocus
          value={username}
          availability={availability}
          error={error}
          onChange={(value) => {
            setUsername(value);
            setFormError(null);
          }}
          onBlur={() => setTouched(true)}
        />
        {formError && <FormAlert>{formError}</FormAlert>}
        <SubmitButton pending={pending} pendingLabel="Saving…">
          Continue
        </SubmitButton>
      </form>

      <p className="text-muted-foreground text-sm">
        {signedInAs && (
          <>
            Signed in as <span className="text-foreground font-medium">{signedInAs}</span>.{" "}
          </>
        )}
        Not you?{" "}
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="text-foreground font-medium underline-offset-4 hover:underline"
        >
          Sign out
        </button>
      </p>
    </div>
  );
}
