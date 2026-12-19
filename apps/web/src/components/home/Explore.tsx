import Link from "next/link";
import { ArrowUpRight, Layers, Route, Sparkles } from "lucide-react";
import { Reveal } from "../Reveal";
import { IconWell } from "../ui";

const LINKS = [
  { href: "/hizmetler", icon: Sparkles, title: "Hizmetler", text: "Kasa, destekçi onayı, haklar ve iade: neyi neden kodla güvenceye alıyoruz." },
  { href: "/nasil-calisir", icon: Route, title: "Nasıl çalışır", text: "Fonla, kanıt gönder, onayla, öde ya da iade et. Dört adım." },
  { href: "/projeler", icon: Layers, title: "Projeler", text: "Hackathon demo projeleri ve zincirdeki canlı kampanyalar." },
];

/** Landing hand-off: one raised panel with three rows that lead to the detail pages. */
export function Explore() {
  return (
    <section className="pb-8 pt-8 md:pt-12">
      <Reveal className="neu divide-y divide-line px-6 md:px-8">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="group flex items-center gap-5 py-6 md:gap-6 md:py-7">
            <IconWell className="transition-colors duration-200 group-hover:bg-accent group-hover:text-white">
              <l.icon className="size-5" strokeWidth={1.9} />
            </IconWell>
            <div className="min-w-0 flex-1">
              <p className="font-display text-[19px] font-bold tracking-[-0.02em] transition-colors group-hover:text-accent-strong">{l.title}</p>
              <p className="mt-1 text-[15px] leading-[1.6] text-muted">{l.text}</p>
            </div>
            <ArrowUpRight className="size-5 shrink-0 text-faint transition-all duration-200 ease-[var(--ease-spring)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" strokeWidth={2} />
          </Link>
        ))}
      </Reveal>
    </section>
  );
}
