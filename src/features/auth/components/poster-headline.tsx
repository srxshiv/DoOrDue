import { Fragment } from "react";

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

type PosterHeadlineProps = {
  words: HeadlineWord[];
  caption?: string;
  /** 2 when the poster sits under a page that already has its own title. */
  level?: 1 | 2;
};

/** The poster's headline: huge condensed words rising in one by one, then a short caption. */
export function PosterHeadline({ words, caption, level = 1 }: PosterHeadlineProps) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className="flex max-w-[min(100%,70rem)] flex-col items-center gap-4 text-center sm:gap-5">
      {/* Short headlines keep to one line; longer ones stack into a block. */}
      <Heading className="font-display max-w-[7.4em] text-[clamp(3.4rem,min(9vw,11.5vh),8.75rem)] leading-[0.9] font-extrabold tracking-[-0.04em] text-balance [font-stretch:76%] [word-spacing:0.1em]">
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
      </Heading>
      {caption && (
        <p className="animate-fade-rise text-muted-foreground max-w-[38ch] text-[1.0625rem] leading-relaxed text-pretty [animation-delay:420ms] sm:text-[1.125rem] lg:max-w-[56ch]">
          {caption}
        </p>
      )}
    </div>
  );
}
