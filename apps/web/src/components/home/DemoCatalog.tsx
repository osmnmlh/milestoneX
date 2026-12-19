import Link from "next/link";
import { demoMon, demoProjects } from "@/lib/demoCatalog";

export function DemoCatalog() {
  return (
    <section aria-labelledby="demo-heading" className="pt-10 md:pt-16">
      <h2 id="demo-heading" className="font-display text-3xl font-bold tracking-tight text-ink md:text-4xl">
        Hackathon <span className="text-grad">demo projeleri</span>
      </h2>
      <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-muted">
        Monad Blitz Kayseri için hazırlanmış bağımsız örnek projeler. Takım adları esinlenmedir;
        gerçek ekiplerin projeleri veya onayı değildir. Zincire henüz bağlanmamış bu örneklerde yatırım yapılamaz.
      </p>
      <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {demoProjects.map((project) => (
          <li key={project.id} className="neu flex flex-col p-6">
            <div className="flex items-center justify-between gap-2">
              <span aria-hidden="true" className="text-3xl">{project.icon}</span>
              <span className="rounded-full border border-current px-2.5 py-1 text-xs font-medium text-muted">Demo konsepti</span>
            </div>
            <p className="mt-5 text-xs font-semibold text-muted">{project.teamTheme} · {project.category}</p>
            <h3 className="mt-2 font-display text-2xl font-bold text-ink">{project.title}</h3>
            <p className="mt-2 grow text-sm leading-relaxed text-muted">{project.summary}</p>
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
              <span><strong>{demoMon(project.fundingTargetWei)}</strong> örnek hedef</span>
              <span><strong>{project.milestones.length}</strong> aşama</span>
            </div>
            <Link
              href={`/projeler/demo/${project.id}`}
              className="neu-soft mt-5 block rounded-xl px-4 py-3 text-center text-sm font-semibold text-ink transition hover:opacity-75 focus-visible:ring-2 focus-visible:ring-current"
            >
              Detay ve GitHub kanıtları <span aria-hidden="true">↗</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
