"use client";
import { Layers } from "lucide-react";
import { fmtAmount, pct } from "@/lib/labels";
import type { ProjectData } from "./useProject";

const R = (v?: bigint) => fmtAmount(v, 18);

export function RightsPanel({ data }: { data: ProjectData }) {
  const { rights, user, p } = data;
  const vested = pct(p.released, p.target);
  return (
    <div className="bento p-6 md:p-7">
      <div className="flex items-center gap-2">
        <Layers className="size-5 text-gold" strokeWidth={1.75} />
        <p className="font-display text-lg font-medium tracking-[-0.02em]">Proje hakları</p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Cell label="Senin birimlerin" value={user.address ? R(user.rights) : "—"} strong />
        <Cell label="Kurucu birimleri" value={R(rights.founderRights)} />
        <Cell label="Toplam oluşan" value={R(rights.totalSupply)} />
        <Cell label="Havuz (destekçi / kurucu)" value={`${R(rights.investorPool)} / ${R(rights.founderPool)}`} />
      </div>
      <div className="mt-5">
        <div className="flex justify-between text-xs text-muted">
          <span>Serbest kalan para = oluşan haklar</span>
          <span className="tabular-nums">%{vested.toFixed(0)}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sunken">
          <div className="h-full rounded-full bg-accent transition-[width] duration-1000 ease-[var(--ease-soft)]" style={{ width: `${vested}%` }} />
        </div>
      </div>
      <p className="mt-4 text-[13px] leading-relaxed text-muted">
        <b className="font-medium text-ink-2">Haklar paranın peşinden gider.</b> Birimler yalnızca bir kademe onaylanıp
        ödeme yapıldığında, aynı işlemde oluşur. Harcanmamış para için kimse hak sahibi olmaz.
      </p>
    </div>
  );
}

function Cell({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-white/[0.03] p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 truncate font-display tabular-nums tracking-[-0.02em] ${strong ? "text-xl font-medium text-ink" : "text-base text-ink-2"}`}>
        {value}
      </p>
    </div>
  );
}
