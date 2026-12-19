import { Reveal } from "../Reveal";
import { SectionHead } from "../SectionHead";

const SERVICES = [
  {
    title: "Proje başına kasa",
    text: "Her projenin kendi escrow kontratı var. Para kurucunun cüzdanına değil, kurallara emanet; kampanyalar birbirinin durumuna dokunmaz.",
  },
  {
    title: "Sermaye ağırlıklı oy",
    text: "Her kademeyi destekçiler onaylar. Oy ağırlığı katkıyla orantılı, eşik toplam fonun yarısı. Sonucu herkes sonuçlandırabilir.",
  },
  {
    title: "Haklar parayla gelir",
    text: "Proje hakları yalnızca para serbest kaldıkça oluşur. Ödeme ve hak aynı işlemde; biri olmadan diğeri olmaz.",
  },
  {
    title: "Harcanmamış kısım geri",
    text: "Proje durursa her destekçi kalan paydaki payını kendisi çeker. Kimseyi beklemez, kimseye muhtaç değildir.",
  },
  {
    title: "Kanıtla ilerle",
    text: "Kurucu her kademede kanıt bağlantısını ve hash'ini zincire yazar. Herkes aynı belgeye bakarak karar verir.",
  },
  {
    title: "Küçük katkı, gerçek söz",
    text: "Monad dokümanlarına göre ücretler bir sentin altında, kesinlik 600 ms. Küçük bir katkı ve tek bir oy bile anlamlı.",
  },
];

export function Services() {
  return (
    <section id="hizmetler" className="scroll-mt-20 py-24 md:py-36">
      <SectionHead
        index="01"
        eyebrow="Hizmetler"
        lines={["Güven kodda.", <span key="2" className="text-accent">Söze gerek yok.</span>]}
        lede="MilestoneX, küçük ekipler ile onları destekleyenler arasındaki anlaşmayı akıllı kontratlara taşır."
      />
      <ol className="mt-16 md:mt-24">
        {SERVICES.map((s, i) => (
          <Reveal as="li" key={s.title} delay={(i % 2) * 60}>
            <div className="group grid grid-cols-[56px_1fr] items-baseline gap-x-6 gap-y-3 border-t border-line py-8 transition-colors duration-200 hover:border-accent-line md:grid-cols-[120px_1.1fr_1fr] md:gap-x-12 md:py-10">
              <span className="font-poster text-3xl tabular-nums text-faint transition-colors duration-200 group-hover:text-accent md:text-5xl">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="font-display text-2xl font-semibold tracking-[-0.025em] transition-transform duration-300 ease-[var(--ease-spring)] group-hover:translate-x-1 md:text-[32px]">
                {s.title}
              </h3>
              <p className="col-start-2 max-w-lg text-[16px] leading-[1.7] text-muted md:col-start-3">{s.text}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
