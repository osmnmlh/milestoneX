"use client";
import { fmtAmount, UNIT } from "@/lib/labels";
import { useDirectory } from "@/lib/useDirectory";

/** Live chain numbers as a slow ticker tape along the bottom of the hero. */
export function Ticker() {
  const { items, configured } = useDirectory();
  if (!configured) return null;
  const locked = items.reduce((a, p) => a + ((p.funded ?? 0n) - (p.released ?? 0n) - (p.refunded ?? 0n)), 0n);
  const released = items.reduce((a, p) => a + (p.released ?? 0n), 0n);
  const backers = items.reduce((a, p) => a + (p.backers ?? 0n), 0n);
  const cells = [
    ["Proje", String(items.length)],
    [`Kasada kilitli`, `${fmtAmount(locked)} ${UNIT}`],
    [`Kurucuya ödenen`, `${fmtAmount(released)} ${UNIT}`],
    ["Destekçi kaydı", backers.toString()],
    ...items.slice(0, 6).map((p) => [p.name ?? "…", `${fmtAmount(p.funded)}/${fmtAmount(p.target)}`]),
  ];
  const row = (k: string) =>
    cells.map(([label, value], i) => (
      <span key={`${k}${i}`} className="flex shrink-0 items-baseline gap-3 px-8">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/55">{label}</span>
        <span className="font-display text-lg font-semibold tabular-nums text-ink">{value}</span>
      </span>
    ));
  return (
    <div className="relative border-y border-white/15 bg-black/30 py-3.5 backdrop-blur-md">
      <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
        <div className="flex animate-[ticker_40s_linear_infinite] motion-reduce:animate-none">
          {row("a")}
          {row("b")}
        </div>
      </div>
      <span className="absolute -top-2.5 left-5 flex items-center gap-1.5 rounded-sm bg-good px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#062517]">
        <span className="size-1.5 animate-pulse rounded-full bg-[#062517]" /> Canlı
      </span>
    </div>
  );
}
