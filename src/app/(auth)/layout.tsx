import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-10">
      <div className="flex w-full max-w-[24rem] flex-col items-center gap-8">
        <Link href="/" aria-label="Do Or Due home" className="text-lg">
          <Logo />
        </Link>
        <div className="surface w-full p-6 sm:p-8">{children}</div>
      </div>
    </main>
  );
}
