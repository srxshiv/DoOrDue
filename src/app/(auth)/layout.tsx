import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <Link href="/" className="text-center text-xl font-semibold tracking-tight">
          Do Or Due
        </Link>
        {children}
      </div>
    </main>
  );
}
