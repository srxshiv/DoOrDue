import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl">
        <Logo className="gap-3 [&>span:first-child]:size-11 [&>span:first-child]:rounded-2xl" />
      </h1>
      <p className="text-muted-foreground max-w-md">
        Your habits, your rules, every day at a glance.
      </p>
      <div className="flex gap-3">
        <Button asChild size="lg" className="rounded-full px-6">
          <Link href="/sign-up">Get started</Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="rounded-full px-6">
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </div>
    </main>
  );
}
