import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AppNav, MobileNav } from "@/components/app-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "@/features/auth/components/user-menu";
import { requireUser } from "@/features/auth/session";
import { TimeZoneSync } from "@/features/settings/components/time-zone-sync";
import { RunningClocks } from "@/features/timers/components/running-clocks";
import { listRunningTimers } from "@/features/timers/data";

async function Account() {
  const user = await requireUser();
  return <UserMenu name={user.name} username={user.username} email={user.email} />;
}

async function Clocks() {
  const user = await requireUser();
  return <RunningClocks timers={await listRunningTimers(user.id)} />;
}

async function TimeZoneBanner() {
  const user = await requireUser();
  return <TimeZoneSync profileZone={user.timezone} />;
}

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-background/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[100rem] items-center gap-8 px-4 sm:px-6 lg:px-10">
          <Link href="/app" aria-label="Do Or Due" className="text-[1.0625rem] whitespace-nowrap">
            <Logo />
          </Link>
          <Suspense>
            <AppNav />
          </Suspense>
          <div className="ml-auto flex items-center gap-1.5">
            <Suspense>
              <Clocks />
            </Suspense>
            <Button asChild size="sm" className="mr-1 rounded-full max-sm:size-8 max-sm:px-0">
              <Link href="/app/habits/new" aria-label="Add habit">
                <Plus data-icon="inline-start" className="max-sm:m-0" />
                <span className="max-sm:hidden">Add habit</span>
              </Link>
            </Button>
            <ThemeToggle />
            <Suspense fallback={<Skeleton className="size-9 rounded-full" />}>
              <Account />
            </Suspense>
          </div>
        </div>
      </header>
      <Suspense>
        <TimeZoneBanner />
      </Suspense>
      {/* Each page brings its own Suspense boundary: one here would sit above the part that
          changes when moving between pages, so it could never show a fallback for them. */}
      <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-6 px-4 pt-6 pb-28 sm:px-6 md:pb-12 lg:px-10 lg:pt-8">
        {children}
      </main>
      <Suspense>
        <MobileNav />
      </Suspense>
    </div>
  );
}
