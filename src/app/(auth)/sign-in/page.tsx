import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/features/auth/components/auth-page";
import { AuthSkeleton } from "@/features/auth/components/auth-skeleton";
import { AuthStage } from "@/features/auth/components/auth-stage";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <AuthStage
      mode="sign-in"
      title={["Your", "streak", { marked: "missed" }, "you."]}
      caption="Sign in and tick off today."
    >
      <Suspense fallback={<AuthSkeleton fields={2} />}>
        <AuthPage mode="sign-in" searchParams={searchParams} />
      </Suspense>
    </AuthStage>
  );
}
