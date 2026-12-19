import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { fmtAmount, MODE_TR, pct, STATE_TR, UNIT } from "@/lib/labels";
import type { ProjectSummary } from "@/lib/useDirectory";
import { Badge } from "./ui";

/** One project as an editorial row: number, name + status, funding progress, amount. */
export function ProjectRow({ p, index }: { p: ProjectSummary; index: number }) {
  const st = p.state !== undefined ? STATE_TR[p.state] : undefined;
  const progress = pct(p.funded, p.target);
  const step =
    p.state === 3
      ? "Tüm kademeler bitti"
      : p.count !== undefined && p.current !== undefined
        ? `Kademe ${Math.min(Number(p.current) + 1, Number(p.count))}/${p.count}`
        : "…";
  return (
    <Link
      href={`/p/${p.address}`}
      className="group grid grid-cols-[40px_1fr_auto] items-center gap-x-5 gap-y-4 border-t border-line py-7 transition-colors duration-200 hover:border-accent-line md:grid-cols-[64px_1.4fr_1fr_170px_32px] md:gap-x-10"
    >
      <span className="font-poster text-2xl tabular-nums text-faint transition-colors duration-200 group-hover:text-accent">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div className="min-w-0">
        <h3 className="truncate font-display text-xl font-semibold tracking-[-0.02em] transition-transform duration-300 ease-[var(--ease-spring)] group-hover:translate-x-1 md:text-2xl">
          {p.name ?? "…"}
        </h3>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-muted">
          <Badge tone={st?.tone}>{st?.label ?? "…"}</Badge>
          {p.mode !== undefined && <span>{MODE_TR[p.mode]} modu</span>}
          <span aria-hidden>·</span>
          <span>{p.backers?.toString() ?? "…"} destekçi</span>
          <span aria-hidden>·</span>
          <span>{step}</span>
        </div>
      </div>
      <ArrowUpRight
        className="size-5 text-faint transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent md:order-last"
        strokeWidth={1.75}
      />
      <div className="col-span-3 md:col-span-1">
        <div className="h-1 overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-1000 ease-[var(--ease-soft)]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-xs tabular-nums text-muted">%{Math.round(progress)} fonlandı</p>
      </div>
      <p className="col-span-3 font-display text-lg font-semibold tabular-nums md:col-span-1 md:text-right">
        {fmtAmount(p.funded)} <span className="font-normal text-muted">/ {fmtAmount(p.target)} {UNIT}</span>
      </p>
    </Link>
  );
}
