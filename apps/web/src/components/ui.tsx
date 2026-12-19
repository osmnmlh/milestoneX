import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "good" | "bad";

const VARIANTS: Record<Variant, string> = {
  primary:
    "text-white bg-accent hover:bg-accent-strong",
  secondary:
    "text-ink bg-white/[0.06] border border-line-strong backdrop-blur hover:bg-white/[0.1] hover:border-white/25",
  ghost: "text-ink-2 hover:bg-white/[0.06] hover:text-ink",
  good: "text-[#062517] bg-good hover:brightness-110",
  bad: "text-bad bg-bad-soft border border-bad/30 hover:bg-bad/20",
};

/**
 * Buttons: min 44px tall at md (Fitts), snappy 150ms feedback, press scale.
 * `sm` keeps a 36px visual size but gets an invisible 10px hit margin (.hit).
 */
export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }) {
  const sz =
    size === "sm" ? "hit h-9 px-3.5 text-[13px]" : size === "lg" ? "h-14 px-7 text-base" : "h-11 px-5 text-sm";
  return (
    <button
      {...props}
      className={`inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.005em] transition-[transform,filter,box-shadow,background-color,border-color] duration-150 ease-[var(--ease-snap)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${sz} ${VARIANTS[variant]} ${className}`}
    />
  );
}

type Tone = "neutral" | "accent" | "good" | "bad" | "warn";
const TONES: Record<Tone, string> = {
  neutral: "bg-white/[0.07] text-ink-2",
  accent: "bg-accent-soft text-accent-strong",
  good: "bg-good-soft text-good",
  bad: "bg-bad-soft text-bad",
  warn: "bg-warn-soft text-warn",
};

export function Badge({ tone = "neutral", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}

/** Script-font eyebrow above section titles (neon sign feel). */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-muted">{children}</p>;
}

/** Poster headline: condensed, uppercase, gradient. */
export function Poster({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`font-poster uppercase leading-[0.92] tracking-[0.005em] ${className}`}>{children}</span>
  );
}
