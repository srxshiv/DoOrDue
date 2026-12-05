import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthPage } from "@/features/auth/components/auth-page";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-center text-2xl font-semibold tracking-tight">Create your account</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <AuthPage mode="sign-up" searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
