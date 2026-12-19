import { ShieldAlert } from "lucide-react";

export function RiskBox({ mode }: { mode?: number }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-warn/25 bg-warn-soft/40 p-6 md:p-7">
      <div className="flex items-center gap-2">
        <ShieldAlert className="size-5 text-warn" strokeWidth={1.75} />
        <p className="font-medium">Riskleri bil</p>
      </div>
      <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-muted">
        <li>
          <b className="font-medium text-ink-2">Çoğunluk kuralı:</b> Karar, toplam fonun %50&apos;sinden fazlasıyla verilir; az
          oy kullanılsa da sonuç bağlayıcıdır.{" "}
          {mode === 1
            ? "Bu proje İyimser modda: pencere bittiğinde evet ≥ hayır ise ödeme yapılır, sessizlik onay sayılır."
            : "Bu proje Çoğunluk modunda: pencere bittiğinde %50'yi aşan evet yoksa kademe reddedilir."}
        </li>
        <li>
          <b className="font-medium text-ink-2">Süreler:</b> Fonlama ve teslim süreleri kaçarsa herkes projeyi iptal edebilir.
          Onaylanmış ödemeler kesindir, geri alınamaz.
        </li>
        <li>
          <b className="font-medium text-ink-2">Kanıt:</b> Hash, kurucunun belgeye bağlılığını kanıtlar; işin kalitesini değil.
        </li>
        <li>
          <b className="font-medium text-ink-2">Testnet:</b> Proje hakları devredilemez testnet birimleridir; hisse, yatırım ya
          da getiri vaadi değildir.
        </li>
      </ul>
    </div>
  );
}
