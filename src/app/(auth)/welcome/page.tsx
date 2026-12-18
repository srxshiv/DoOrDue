import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { readNextPath } from "@/features/auth/components/auth-page";
import { AuthSkeleton } from "@/features/auth/components/auth-skeleton";
import { AuthStage } from "@/features/auth/components/auth-stage";
import { ChooseUsernameForm } from "@/features/auth/components/choose-username-form";
import { suggestUsername } from "@/features/auth/schema";
import { requireSession } from "@/features/auth/session";

export const metadata: Metadata = { title: "Pick your username" };

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <AuthStage title={["Claim", "your", { marked: "name." }]}>
      <Suspense fallback={<AuthSkeleton fields={1} />}>
        <Welcome searchParams={searchParams} />
      </Suspense>
    </AuthStage>
  );
}

async function Welcome({ searchParams }: Pick<PageProps<"/welcome">, "searchParams">) {
  const nextPath = await readNextPath(searchParams);
  const user = await requireSession();
  if (user.username) redirect(nextPath);

  return (
    <ChooseUsernameForm
      nextPath={nextPath}
      suggestion={suggestUsername(user.name, user.email)}
      firstName={user.name.trim().split(/\s+/)[0] ?? ""}
      signedInAs={user.email}
    />
  );
}
