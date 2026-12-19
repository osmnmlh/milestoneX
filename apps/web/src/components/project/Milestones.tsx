"use client";
import { useState } from "react";
import { Check, ChevronDown, Clock, ExternalLink, Fingerprint, Lock, X } from "lucide-react";
import { fmtAmount, MSTATUS_TR, UNIT } from "@/lib/labels";
import { fmtCountdown, fmtDate, useNow } from "@/lib/useNow";
import { Badge } from "../ui";
import { VoteBar } from "./VoteBar";
import type { ProjectData } from "./useProject";

export function Milestones({ data }: { data: ProjectData }) {
  const { milestones, p, optimisticVote } = data;
  const now = useNow();
  // Expand the same element: a milestone row grows in place to show its details.
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const isOpen = (i: number, current: boolean) => open[i] ?? current;

  return (
    <div className="bento p-6 md:p-8">
      <div className="flex items-baseline justify-between">
        <h2 className="font-poster text-3xl uppercase tracking-[0.01em]">Kademeler</h2>
        <span className="text-sm text-muted">{milestones?.length ?? "…"} kademe</span>
      </div>
      <ol className="relative mt-7">
        {(milestones ?? []).map((m, i) => {
          const isCurrent = BigInt(i) === p.current && (p.state === 1 || p.state === 2);
          const st = MSTATUS_TR[m.status];
          const last = i === (milestones?.length ?? 0) - 1;
          const inReview = m.status === 1;
          const left = Number(m.reviewEnd) - now;
          const opt = optimisticVote?.index === i ? optimisticVote : null;
          const expanded = isOpen(i, isCurrent);
          return (
            <li key={i} className="relative flex gap-4 pb-4 last:pb-0">
              {!last && (
                <span
                  className={`absolute left-[17px] top-11 bottom-0 w-0.5 rounded ${m.status === 2 ? "bg-good/50" : "bg-white/10"}`}
                  aria-hidden
                />
              )}
              <Node status={m.status} current={isCurrent} />
              <div
                className={`flex-1 rounded-2xl border transition-[background-color,border-color] duration-200 ${
                  isCurrent ? "border-accent-line bg-accent-soft/60" : "border-line bg-white/[0.02] hover:bg-white/[0.04]"
                }`}
              >
                <button
                  onClick={() => setOpen((o) => ({ ...o, [i]: !expanded }))}
                  aria-expanded={expanded}
                  className="flex min-h-14 w-full items-center gap-3 px-5 py-4 text-left"
                >
                  <span className="flex-1">
                    <span className="block font-semibold">
                      Kademe {i + 1}
                      <span className="ml-2 font-normal tabular-nums text-muted">
                        {fmtAmount(m.amount)} {UNIT}
                      </span>
                    </span>
                    {inReview && left > 0 && (
                      <span className="mt-0.5 block text-[13px] text-warn">Oylama {fmtCountdown(left)} sonra kapanıyor</span>
                    )}
                  </span>
                  <Badge tone={st.tone}>{st.label}</Badge>
                  <ChevronDown
                    className={`size-4 text-muted transition-transform duration-300 ease-[var(--ease-spring)] ${expanded ? "rotate-180" : ""}`}
                    strokeWidth={2}
                  />
                </button>

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-soft)] ${
                    expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="space-y-4 px-5 pb-5">
                      <p className="flex items-center gap-1.5 text-[13px] text-muted">
                        <Clock className="size-3.5" strokeWidth={1.75} />
                        Teslim son tarihi {fmtDate(m.submitDeadline)}
                        {m.status === 0 && isCurrent && Number(m.submitDeadline) > now && (
                          <span className="text-ink-2">· {fmtCountdown(Number(m.submitDeadline) - now)} kaldı</span>
                        )}
                      </p>
                      {m.status >= 1 && m.evidenceURI && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
                          <a
                            href={m.evidenceURI}
                            target="_blank"
                            rel="noreferrer"
                            className="hit inline-flex items-center gap-1 font-semibold text-accent-strong hover:text-accent"
                          >
                            Kanıtı aç <ExternalLink className="size-3.5" strokeWidth={2} />
                          </a>
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-muted" title={m.evidenceHash}>
                            <Fingerprint className="size-3.5" strokeWidth={1.75} />
                            {m.evidenceHash.slice(0, 10)}…{m.evidenceHash.slice(-6)}
                          </span>
                        </div>
                      )}
                      {m.status >= 1 && (
                        <VoteBar
                          yes={m.yesWeight}
                          no={m.noWeight}
                          total={p.funded}
                          pendingYes={opt?.support ? opt.weight : 0n}
                          pendingNo={opt && !opt.support ? opt.weight : 0n}
                        />
                      )}
                      {m.status === 0 && !isCurrent && (
                        <p className="text-[13px] text-muted">Önceki kademeler bitince açılır. Para bu süre boyunca kasada kilitli.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Node({ status, current }: { status: number; current: boolean }) {
  const base = "relative z-10 mt-3 flex size-9 shrink-0 items-center justify-center rounded-full";
  if (status === 2)
    return (
      <span className={`${base} bg-good text-[#062517]`}>
        <Check className="size-4" strokeWidth={3} />
      </span>
    );
  if (status === 3)
    return (
      <span className={`${base} bg-bad text-white`}>
        <X className="size-4" strokeWidth={3} />
      </span>
    );
  if (current)
    return (
      <span className={`${base} bg-accent-soft ring-1 ring-accent-line`}>
        <span className="absolute inset-0 animate-ping rounded-full bg-accent/25" />
        <span className="size-3 rounded-full bg-accent" />
      </span>
    );
  return (
    <span className={`${base} border border-line-strong bg-surface text-faint`}>
      <Lock className="size-3.5" strokeWidth={2} />
    </span>
  );
}
