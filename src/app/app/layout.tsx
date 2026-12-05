import Link from "next/link";
import { Suspense } from "react";
import { AppNav } from "@/components/app-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "@/features/auth/components/user-menu";
import { requireUser } from "@/features/auth/session";
import { TimeZoneSync } from "@/features/settings/components/time-zone-sync";

async function Account() {
  const user = await requireUser();
  return <UserMenu name={user.name} email={user.email} />;
}

async function TimeZoneBanner() {
  const user = await requireUser();
  return <TimeZoneSync profileZone={user.timezone} />;
}

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-background sticky top-0 z-40 flex h-14 items-center gap-4 border-b px-4">
        <Link href="/app" className="font-semibold tracking-tight whitespace-nowrap">
          Do Or Due
        </Link>
        <Suspense>
          <AppNav />
        </Suspense>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
            <Account />
          </Suspense>
        </div>
      </header>
      <Suspense>
        <TimeZoneBanner />
      </Suspense>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6">
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>{children}</Suspense>
      </main>
    </div>
  );
}
