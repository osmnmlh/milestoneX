"use client";
import Link from "next/link";
import { use } from "react";
import { isAddress, type Address } from "viem";
import { ArrowLeft, ArrowUpRight, Users } from "lucide-react";
import { addrUrl } from "@/lib/chain";
import { fmtAmount, MODE_TR, pct, STATE_TR, UNIT } from "@/lib/labels";
import { useProject } from "@/components/project/useProject";
import { Milestones } from "@/components/project/Milestones";
import { ActionPanel } from "@/components/project/ActionPanel";
import { RightsPanel } from "@/components/project/RightsPanel";
import { RiskBox } from "@/components/project/RiskBox";
import { Reveal } from "@/components/Reveal";
import { Badge } from "@/components/ui";

export default function ProjectPage({ params }: { params: Promise<{ escrow: string }> }) {
  const raw = use(params).escrow;
  if (!isAddress(raw)) {
    return <p className="py-24 text-center text-muted">Geçersiz proje adresi.</p>;
  }
  return <Project escrow={raw} />;
}

function Project({ escrow }: { escrow: Address }) {
  const data = useProject(escrow);
  const { p } = data;

  if (data.notFound) {
    return <p className="py-24 text-center text-muted">Bu adreste bir MilestoneX projesi bulunamadı (Monad Testnet).</p>;
  }

  const st = p.state !== undefined ? STATE_TR[p.state] : undefined;
  const inEscrow =
    p.funded !== undefined && p.released !== undefined ? p.funded - p.released - (p.refunded ?? 0n) : undefined;
  const progress = pct(p.funded, p.target);

  return (
    <div className="pb-10 pt-10 md:pt-14">
      <Link
        href="/#projeler"
        className="hit group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" strokeWidth={1.75} />
        Projeler
      </Link>

      <header className="mt-6 animate-fade-up">
        <div className="flex flex-wrap items-center gap-2">
          {st && <Badge tone={st.tone}>{st.label}</Badge>}
          {p.mode !== undefined && <Badge>{MODE_TR[p.mode]} modu</Badge>}
          <Badge>
            <Users className="size-3.5" strokeWidth={2} /> {p.backers?.toString() ?? "…"} destekçi
          </Badge>
        </div>
        <h1 className="mt-5 font-poster text-[clamp(48px,7vw,96px)] uppercase leading-[0.92] tracking-[0.005em]">
          {p.name ?? <span className="text-faint">Yükleniyor…</span>}
        </h1>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
          <ExtLink href={addrUrl(escrow)}>Escrow kontratı</ExtLink>
          {p.rights && <ExtLink href={addrUrl(p.rights)}>Hak kontratı</ExtLink>}
          {p.founder && <ExtLink href={addrUrl(p.founder)}>Kurucu {p.founder.slice(0, 6)}…{p.founder.slice(-4)}</ExtLink>}
        </div>
      </header>

      {/* Ledger strip: one row of figures, ruled, no cards */}
      <Reveal className="mt-12 border-y border-line-strong">
        <dl className="grid divide-line md:grid-cols-[1.6fr_1fr_1fr] md:divide-x">
          <div className="py-7 md:pr-10">
            <dt className="text-[12px] font-semibold uppercase tracking-[0.18em] text-muted">Toplanan</dt>
            <dd className="mt-3 font-display text-5xl font-semibold tabular-nums tracking-[-0.04em]">
              {fmtAmount(p.funded)}
              <span className="text-xl font-normal text-muted"> / {fmtAmount(p.target)} {UNIT}</span>
            </dd>
          </div>
          <Figure label="Kurucuya ödenen" value={fmtAmount(p.released)} tone="good" />
          <Figure label="Kasada kilitli" value={fmtAmount(inEscrow)} />
        </dl>
        <div className="relative h-1 bg-white/[0.06]">
          <div
            className="absolute inset-y-0 left-0 bg-accent transition-[width] duration-1000 ease-[var(--ease-soft)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </Reveal>

      <div className="mt-10 grid items-start gap-5 md:mt-14 md:gap-8 lg:grid-cols-[1.6fr_1fr]">
        <Reveal>
          <Milestones data={data} />
        </Reveal>
        <div className="space-y-4 md:space-y-5 lg:sticky lg:top-20">
          <Reveal delay={80}>
            <ActionPanel data={data} />
          </Reveal>
          <Reveal delay={140}>
            <RightsPanel data={data} />
          </Reveal>
          <Reveal delay={200}>
            <RiskBox mode={p.mode} />
          </Reveal>
        </div>
      </div>
    </div>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: "good" }) {
  return (
    <div className="border-t border-line py-7 md:border-t-0 md:px-10">
      <dt className="text-[12px] font-semibold uppercase tracking-[0.18em] text-muted">{label}</dt>
      <dd className="mt-3 font-display text-4xl font-semibold tabular-nums tracking-[-0.04em]">
        <span className={tone === "good" ? "text-good" : ""}>{value}</span> <span className="text-base font-normal text-muted">{UNIT}</span>
      </dd>
    </div>
  );
}

function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1 transition-colors hover:text-accent">
      {children}
      <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px" strokeWidth={2} />
    </a>
  );
}
