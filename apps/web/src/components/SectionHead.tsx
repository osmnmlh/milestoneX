import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

/**
 * Editorial section header: numbered kicker with a rule, condensed poster title whose
 * lines are revealed through a mask (staggered), optional lede on the right.
 */
export function SectionHead({
  index,
  eyebrow,
  lines,
  lede,
}: {
  index: string;
  eyebrow: string;
  lines: ReactNode[];
  lede?: ReactNode;
}) {
  return (
    <Reveal className="border-t border-line-strong pt-6">
      <p className="flex items-center justify-between text-[12px] font-semibold uppercase tracking-[0.2em] text-muted">
        <span>{eyebrow}</span>
        <span className="tabular-nums">{index}</span>
      </p>
      <div className="mt-10 grid items-end gap-8 md:grid-cols-[1.4fr_1fr] md:gap-16">
        <h2 className="font-poster text-[clamp(48px,7vw,104px)] uppercase leading-[0.88] tracking-[0.002em]">
          {lines.map((l, i) => (
            <span key={i} className="-mt-[0.14em] block overflow-hidden pb-[0.04em] pt-[0.14em]">
              <span className="mask-reveal block" style={{ "--reveal-delay": `${i * 110}ms` } as React.CSSProperties}>
                {l}
              </span>
            </span>
          ))}
        </h2>
        {lede && <p className="max-w-md text-[17px] leading-[1.7] text-ink-2 md:pb-2">{lede}</p>}
      </div>
    </Reveal>
  );
}
