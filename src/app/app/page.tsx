import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const user = await requireUser();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Hello, {user.name.split(" ")[0]}</h1>
      <p className="text-muted-foreground">Your habits will appear here.</p>
    </>
  );
}
