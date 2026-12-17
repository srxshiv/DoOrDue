import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/features/auth/components/auth-page";
import { AuthSkeleton } from "@/features/auth/components/auth-skeleton";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <Suspense fallback={<AuthSkeleton fields={4} />}>
      <AuthPage mode="sign-up" searchParams={searchParams} />
    </Suspense>
  );
}
