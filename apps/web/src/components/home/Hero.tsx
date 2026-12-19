import { ArrowDown, ArrowRight } from "lucide-react";
import { Scene } from "./Scene";
import { Ticker } from "./Ticker";

export function Hero() {
  return (
    <section className="relative left-1/2 isolate -mt-16 w-screen -translate-x-1/2 overflow-hidden">
      <Scene />
      <div className="relative mx-auto flex min-h-[min(calc(100svh-60px),860px)] max-w-6xl flex-col justify-end px-5 pb-16 pt-32">
        <p className="flex animate-fade-up items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-ink/70">
          <span className="h-px w-10 bg-ink/50" />
          Monad testnet · Kademe onaylı fonlama
        </p>
        <h1
          lang="en"
          className="mt-6 animate-fade-up font-poster text-[clamp(84px,17.5vw,252px)] uppercase leading-[0.8] tracking-[-0.005em] text-ink [text-shadow:0_2px_0_rgb(0_0_0/0.15)]"
          style={{ animationDelay: "80ms" }}
        >
          Milestone<span className="text-accent">X</span>
        </h1>
        <div className="mt-10 grid animate-fade-up gap-8 border-t border-white/20 pt-8 md:grid-cols-[1.1fr_1fr] md:gap-16" style={{ animationDelay: "200ms" }}>
          <p className="font-script text-[clamp(34px,4vw,52px)] leading-[1.05] text-ink">Sözlere değil, ilerlemeye fonla.</p>
          <div>
            <p className="text-[17px] leading-[1.7] text-ink/80">
              Para, proje başına ayrı bir kasada kilitli durur. Her kademe onaylandığında ödeme ve proje hakları aynı
              işlemde serbest kalır. Proje durursa harcanmamış kısım destekçiye döner.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a
                href="#projeler"
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[15px] font-semibold text-[#14071f] transition-[transform,background-color] duration-150 ease-[var(--ease-snap)] hover:bg-white active:scale-[0.97]"
              >
                Projeleri keşfet
                <ArrowRight className="size-[18px] transition-transform duration-200 ease-[var(--ease-spring)] group-hover:translate-x-1" strokeWidth={2.25} />
              </a>
              <a
                href="#hizmetler"
                className="hit group inline-flex items-center gap-1.5 text-[15px] font-semibold text-ink underline decoration-white/30 underline-offset-[6px] transition-colors hover:decoration-white"
              >
                Nasıl koruyoruz
                <ArrowDown className="size-4 transition-transform duration-200 ease-[var(--ease-spring)] group-hover:translate-y-0.5" strokeWidth={2.25} />
              </a>
            </div>
          </div>
        </div>
      </div>
      <div className="relative animate-fade-up" style={{ animationDelay: "360ms" }}>
        <Ticker />
      </div>
    </section>
  );
}
