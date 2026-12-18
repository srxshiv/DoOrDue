import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/features/auth/components/auth-page";
import { AuthSkeleton } from "@/features/auth/components/auth-skeleton";
import { AuthStage } from "@/features/auth/components/auth-stage";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <AuthStage
      mode="sign-up"
      title={["Make", { marked: "today" }, "count."]}
      caption="A username and a password is all it takes. Your first tick is a minute away."
    >
      <Suspense fallback={<AuthSkeleton fields={4} />}>
        <AuthPage mode="sign-up" searchParams={searchParams} />
      </Suspense>
    </AuthStage>
  );
}
