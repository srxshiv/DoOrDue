import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">It may have been moved or deleted.</p>
      <Button asChild>
        <Link href="/app">Back to the app</Link>
      </Button>
    </main>
  );
}
