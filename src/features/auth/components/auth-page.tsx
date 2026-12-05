import { redirect } from "next/navigation";
import { isGoogleSignInEnabled } from "@/features/auth/auth";
import { AuthForm } from "@/features/auth/components/auth-form";
import { resolveNextPath } from "@/features/auth/paths";
import { getCurrentUser } from "@/features/auth/session";

type AuthPageProps = {
  mode: "sign-in" | "sign-up";
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function AuthPage({ mode, searchParams }: AuthPageProps) {
  const { next } = await searchParams;
  const nextPath = resolveNextPath(typeof next === "string" ? next : null);
  if (await getCurrentUser()) redirect(nextPath);

  return <AuthForm mode={mode} nextPath={nextPath} googleEnabled={isGoogleSignInEnabled()} />;
}
