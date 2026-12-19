"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useDirectory } from "@/lib/useDirectory";
import { ProjectRow } from "../ProjectRow";
import { Reveal } from "../Reveal";
import { SectionHead } from "../SectionHead";

const PAGE = 6;

export function ProjectList() {
  const { items, loading, configured } = useDirectory();
  // Infinite scroll: render PAGE rows at a time, load more when the sentinel nears the viewport.
  const [visible, setVisible] = useState(PAGE);
  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = visible < items.length;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible((v) => v + PAGE), {
      rootMargin: "400px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, visible]);

  return (
    <section id="projeler" className="scroll-mt-20 py-24 md:py-36">
      <SectionHead
        index="03"
        eyebrow="Projeler"
        lines={["Zincirdeki", <span key="2" className="text-accent">kampanyalar</span>]}
        lede="Liste doğrudan zincirden okunur: durum, kademe, toplanan tutar. Bir projeye tıkla, kasasını aç."
      />

      {!configured ? (
        <Empty title="Kontrat adresi tanımlı değil" text="NEXT_PUBLIC_FACTORY değerini deploy çıktısından .env.local dosyasına ekleyin." />
      ) : !loading && items.length === 0 ? (
        <Empty title="Henüz proje yok" text="Factory üzerinden oluşturulan projeler burada görünecek." />
      ) : (
        <ul className="mt-16 border-b border-line md:mt-24">
          {items.slice(0, visible).map((p, i) => (
            <Reveal as="li" key={p.address} delay={(i % PAGE) * 60}>
              <ProjectRow p={p} index={i} />
            </Reveal>
          ))}
        </ul>
      )}
      {hasMore && (
        <div ref={sentinel} className="flex justify-center py-10 text-muted">
          <LoaderCircle className="size-5 animate-spin" strokeWidth={1.75} />
        </div>
      )}
    </section>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <Reveal className="mt-16 border-y border-line py-14 md:mt-24">
      <p className="font-display text-xl font-semibold">{title}</p>
      <p className="mt-2 max-w-md text-[15px] leading-[1.65] text-muted">{text}</p>
    </Reveal>
  );
}
