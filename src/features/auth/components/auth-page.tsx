import { redirect } from "next/navigation";
import { isGoogleSignInEnabled } from "@/features/auth/auth";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { resolveNextPath } from "@/features/auth/paths";
import { getCurrentUser } from "@/features/auth/session";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function readNextPath(searchParams: SearchParams): Promise<string> {
  const { next } = await searchParams;
  return resolveNextPath(typeof next === "string" ? next : null);
}

type AuthPageProps = {
  mode: "sign-in" | "sign-up";
  searchParams: SearchParams;
};

export async function AuthPage({ mode, searchParams }: AuthPageProps) {
  const nextPath = await readNextPath(searchParams);
  if (await getCurrentUser()) redirect(nextPath);

  const googleEnabled = isGoogleSignInEnabled();
  if (mode === "sign-up") return <SignUpForm nextPath={nextPath} googleEnabled={googleEnabled} />;

  const { error } = await searchParams;
  return (
    <SignInForm
      nextPath={nextPath}
      googleEnabled={googleEnabled}
      oauthError={typeof error === "string" ? error : null}
    />
  );
}
