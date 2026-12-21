import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AppNav, AppNavFallback, MobileNav, MobileNavFallback } from "@/components/app-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { RefreshOnReturn } from "@/components/refresh-on-return";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "@/features/auth/components/user-menu";
import { APP_HOME } from "@/features/auth/paths";
import { requireUser } from "@/features/auth/session";
import { TimeZoneSync } from "@/features/settings/components/time-zone-sync";

async function Account() {
  const user = await requireUser();
  return <UserMenu name={user.name} username={user.username} email={user.email} />;
}

async function TimeZoneBanner() {
  const user = await requireUser();
  return <TimeZoneSync profileZone={user.timezone} />;
}

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-background/75 scroll-edge sticky top-0 z-40 backdrop-blur-xl backdrop-saturate-150">
        {/* Three columns with equal sides, so the tabs sit in the true middle of the bar. */}
        <div className="mx-auto grid h-15 w-full max-w-[100rem] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 px-4 sm:px-6 lg:px-10">
          <Link
            href={APP_HOME}
            aria-label="Do Or Due"
            className="justify-self-start text-[1.0625rem] whitespace-nowrap"
          >
            <Logo />
          </Link>
          <Suspense fallback={<AppNavFallback />}>
            <AppNav />
          </Suspense>
          <div className="col-start-3 flex items-center gap-1 justify-self-end">
            <Button asChild size="sm" className="mr-1.5 rounded-full max-lg:size-8 max-lg:px-0">
              <Link href="/app/habits/new" aria-label="Add habit">
                <Plus data-icon="inline-start" className="max-lg:m-0" />
                <span className="max-lg:hidden">Add habit</span>
              </Link>
            </Button>
            <ThemeToggle className="size-8" />
            <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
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
      <main className="page-enter mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-6 px-4 pt-6 pb-30 sm:px-6 md:pb-12 lg:px-10 lg:pt-8">
        {children}
      </main>
      <Suspense fallback={<MobileNavFallback />}>
        <MobileNav />
      </Suspense>
      <RefreshOnReturn />
    </div>
  );
}
