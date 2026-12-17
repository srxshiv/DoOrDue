import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandBanner, BrandPanel } from "@/features/auth/components/brand-panel";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-svh flex-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
      <div className="hidden lg:block">
        <div className="sticky top-0 flex h-svh">
          <BrandPanel />
        </div>
      </div>
      <main className="flex min-w-0 flex-col px-5 pt-4 pb-6 sm:px-10 lg:px-14 xl:px-20">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 text-sm font-medium"
          >
            <ArrowLeft className="size-4" />
            Home
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 flex-col justify-center py-6 sm:py-10">
          <div className="mx-auto flex w-full max-w-[29rem] flex-col gap-8">
            <BrandBanner />
            {children}
          </div>
        </div>
        <p className="text-muted-foreground text-center text-xs">
          Do Or Due · your habits, your rules
        </p>
      </main>
    </div>
  );
}
