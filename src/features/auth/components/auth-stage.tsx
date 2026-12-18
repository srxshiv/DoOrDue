import { Fragment, type ReactNode } from "react";
import { ModeSwitch } from "@/features/auth/components/auth-chrome";
import { cn } from "@/lib/utils";

/** A headline word; `{ marked }` sets one in serif italic on a stroke of lime highlighter. */
export type HeadlineWord = string | { marked: string };

/** A full stop or question mark at the end of the headline is the colour of something due. */
function Punctuated({ text }: { text: string }) {
  const [, body = text, mark] = /^(.*?)([.?!]?)$/.exec(text) ?? [];
  return (
    <>
      {body}
      {mark && <span className="text-due">{mark}</span>}
    </>
  );
}

function Headline({ words, caption }: { words: HeadlineWord[]; caption?: string }) {
  return (
    <div className="flex max-w-[min(100%,70rem)] flex-col items-center gap-4 text-center sm:gap-5">
      {/* Short headlines keep to one line; longer ones stack into a block. */}
      <h1 className="font-display max-w-[7.4em] text-[clamp(3.4rem,min(9vw,11.5vh),8.75rem)] leading-[0.9] font-extrabold tracking-[-0.04em] text-balance [font-stretch:76%] [word-spacing:0.1em]">
        {words.map((word, index) => (
          <Fragment key={index}>
            {index > 0 && " "}
            {/* Each word rises out of its own slot, a beat after the one before. */}
            <span className="-mx-[0.08em] -my-[0.14em] inline-block overflow-hidden px-[0.08em] py-[0.14em] align-bottom">
              <span
                className="animate-word-rise inline-block"
                style={{ animationDelay: `${80 + index * 80}ms` }}
              >
                {typeof word === "string" ? (
                  <Punctuated text={word} />
                ) : (
                  <span className="text-on-lime relative isolate inline-block px-[0.1em] py-[0.05em] font-serif text-[1.07em] font-normal tracking-[-0.01em] italic">
                    <span
                      aria-hidden
                      className="animate-highlight bg-lime border-ink absolute inset-0 -z-10 origin-left -rotate-[1.6deg] rounded-[0.1em] border-[0.025em]"
                    />
                    <Punctuated text={word.marked} />
                  </span>
                )}
              </span>
            </span>
          </Fragment>
        ))}
      </h1>
      {caption && (
        <p className="animate-fade-rise text-muted-foreground max-w-[38ch] text-[1.0625rem] leading-relaxed text-pretty [animation-delay:420ms] sm:text-[1.125rem] lg:max-w-[56ch]">
          {caption}
        </p>
      )}
    </div>
  );
}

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
      <Headline words={title} caption={caption} />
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
