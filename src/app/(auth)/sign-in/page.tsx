import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthPage } from "@/features/auth/components/auth-page";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <div className="flex flex-col gap-7">
      <h1 className="text-center text-xl font-semibold tracking-tight">Welcome back</h1>
      <Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
        <AuthPage mode="sign-in" searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
