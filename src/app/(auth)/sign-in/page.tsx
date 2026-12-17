import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/features/auth/components/auth-page";
import { AuthSkeleton } from "@/features/auth/components/auth-skeleton";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <Suspense fallback={<AuthSkeleton fields={2} />}>
      <AuthPage mode="sign-in" searchParams={searchParams} />
    </Suspense>
  );
}
