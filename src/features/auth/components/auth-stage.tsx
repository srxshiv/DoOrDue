import type { ReactNode } from "react";
import { ModeSwitch } from "@/features/auth/components/auth-chrome";
import { PosterHeadline, type HeadlineWord } from "@/features/auth/components/poster-headline";
import { cn } from "@/lib/utils";

/**
 * One sign-in page: the big headline, then the form column under it. On sign in and sign up the
 * switch between them heads the column, which widens into two on large screens; the switch steps
 * away while a form is on a later step.
 */
export function AuthStage({
  title,
  caption,
  mode,
  children,
}: {
  title: HeadlineWord[];
  caption?: string;
  mode?: "sign-in" | "sign-up";
  children: ReactNode;
}) {
  return (
    <div className="group/stage flex w-full flex-col items-center gap-[clamp(1.75rem,5vh,3rem)]">
      <PosterHeadline words={title} caption={caption} />
      <div
        className={cn(
          "flex w-full max-w-[30rem] flex-col gap-7",
          mode && "lg:max-w-[46rem] lg:group-has-[[data-auth-step]]/stage:max-w-[30rem]",
        )}
      >
        {mode && (
          <div className="w-full group-has-[[data-auth-step]]/stage:hidden lg:max-w-[26rem] lg:self-center">
            <ModeSwitch current={mode} />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
