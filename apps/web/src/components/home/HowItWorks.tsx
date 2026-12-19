import { Reveal } from "../Reveal";
import { SectionHead } from "../SectionHead";

const STEPS = [
  { title: "Fonla", text: "Destekçiler hedefe ulaşana kadar katkı yapar. Hedef dolunca ağırlıklar donar." },
  { title: "Kanıt gönder", text: "Kurucu kademeyi bitirir; kanıt bağlantısını ve hash'ini zincire yazar." },
  { title: "Oyla", text: "Destekçiler katkılarıyla orantılı oy verir. Pencere süreyle sınırlı." },
  { title: "Öde ya da iade et", text: "Onay: ödeme + haklar tek işlemde. Ret: kalan para destekçiye açılır." },
];

export function HowItWorks() {
  return (
    <section id="nasil" className="scroll-mt-20 py-24 md:py-36">
      <SectionHead index="02" eyebrow="Nasıl çalışır" lines={["Dört adım.", <span key="2" className="text-accent">Hepsi zincirde.</span>]} />
      <ol className="relative mt-16 grid gap-12 md:mt-24 md:grid-cols-4 md:gap-8">
        {/* the rail the steps hang from */}
        <span aria-hidden className="absolute left-0 right-0 top-[7px] hidden h-px bg-[linear-gradient(90deg,#ff3d9a,#ff8a3d_50%,rgb(255_255_255/0.12))] md:block" />
        {STEPS.map((s, i) => (
          <Reveal as="li" key={s.title} delay={i * 90} className="relative">
            <span className="relative z-10 block size-[15px] rounded-full border-2 border-canvas bg-accent ring-1 ring-accent" />
            <p className="mt-6 font-poster text-6xl leading-none text-white/[0.12]">{String(i + 1).padStart(2, "0")}</p>
            <h3 className="mt-4 font-display text-xl font-semibold tracking-[-0.02em]">{s.title}</h3>
            <p className="mt-2 max-w-[260px] text-[15px] leading-[1.65] text-muted">{s.text}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
