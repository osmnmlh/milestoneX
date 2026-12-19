import { pct } from "@/lib/labels";

/**
 * Yes / no weight vs TOTAL funded (not vs votes cast), with the 50% threshold marked.
 * pendingYes/pendingNo render an optimistic, striped segment until the receipt lands.
 */
export function VoteBar({
  yes,
  no,
  total,
  pendingYes = 0n,
  pendingNo = 0n,
}: {
  yes: bigint;
  no: bigint;
  total?: bigint;
  pendingYes?: bigint;
  pendingNo?: bigint;
}) {
  const y = pct(yes, total);
  const n = pct(no, total);
  const py = pct(pendingYes, total);
  const pn = pct(pendingNo, total);
  const stripes = "[background-image:repeating-linear-gradient(135deg,rgb(255_255_255/0.35)_0_6px,transparent_6px_12px)]";
  return (
    <div>
      <div className="relative h-3 overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className="absolute inset-y-0 left-0 bg-good transition-[width] duration-500 ease-[var(--ease-spring)]"
          style={{ width: `${y}%` }}
        />
        <div
          className={`absolute inset-y-0 bg-good/60 ${stripes} transition-[width,left] duration-300 ease-[var(--ease-spring)]`}
          style={{ left: `${y}%`, width: `${py}%` }}
        />
        <div
          className="absolute inset-y-0 right-0 bg-bad/85 transition-[width] duration-500 ease-[var(--ease-spring)]"
          style={{ width: `${n}%` }}
        />
        <div
          className={`absolute inset-y-0 bg-bad/50 ${stripes} transition-[width,right] duration-300 ease-[var(--ease-spring)]`}
          style={{ right: `${n}%`, width: `${pn}%` }}
        />
        <div className="absolute inset-y-[-2px] left-1/2 w-0.5 -translate-x-1/2 rounded bg-white/80" />
      </div>
      <div className="mt-2 flex justify-between text-xs tabular-nums text-muted">
        <span className="font-semibold text-good">Evet %{(y + py).toFixed(1)}</span>
        <span>eşik %50</span>
        <span className="font-semibold text-bad">Hayır %{(n + pn).toFixed(1)}</span>
      </div>
    </div>
  );
}
