import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { demoMon, demoProjects, findDemoProject } from "@/lib/demoCatalog";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return demoProjects.map(({ id }) => ({ slug: id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = findDemoProject((await params).slug);
  return { title: project ? `${project.title} (Demo) · MilestoneX` : "Demo · MilestoneX" };
}

export default async function DemoProjectPage({ params }: Props) {
  const project = findDemoProject((await params).slug);
  if (!project) notFound();

  return (
    <article className="py-10 md:py-16">
      <Link href="/projeler" className="text-sm font-semibold text-muted hover:underline">← Tüm projeler</Link>
      <header className="mt-6">
        <p className="text-sm font-semibold text-muted">{project.category} · {project.teamTheme}</p>
        <h1 className="mt-3 font-display text-4xl font-bold text-ink md:text-5xl">
          <span aria-hidden="true">{project.icon} </span>{project.title}
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted">{project.summary}</p>
        <p className="mt-4 rounded-xl border border-current p-3 text-sm leading-relaxed text-muted">
          <strong>Demo konsepti — yatırım yapılamaz.</strong> {project.affiliation} {project.implementation}
        </p>
      </header>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="neu p-5"><p className="text-sm text-muted">Örnek hedef</p><p className="mt-2 font-display text-2xl font-bold">{demoMon(project.fundingTargetWei)}</p></div>
        <div className="neu p-5"><p className="text-sm text-muted">Aşama sayısı</p><p className="mt-2 font-display text-2xl font-bold">{project.milestones.length}</p></div>
        <div className="neu p-5"><p className="text-sm text-muted">Hedef ağ</p><p className="mt-2 font-display text-xl font-bold">Monad testnet</p><p className="text-xs text-muted">Chain ID: {project.chainId}</p></div>
      </div>
      <section className="neu mt-6 p-6">
        <h2 className="font-display text-xl font-bold">Neden Monad?</h2>
        <p className="mt-2 leading-relaxed text-muted">{project.monadFit}</p>
        <h3 className="mt-5 font-semibold">Demo akışı</h3>
        <p className="mt-2 leading-relaxed text-muted">{project.demoFlow}</p>
        <h3 className="mt-5 font-semibold">Hedef kullanıcı</h3>
        <p className="mt-2 text-muted">{project.audience}</p>
      </section>
      <section className="mt-10" aria-labelledby="milestones-heading">
        <h2 id="milestones-heading" className="font-display text-3xl font-bold">Aşamalar ve teslim kanıtları</h2>
        <p className="mt-2 text-sm text-muted">Hedefler örnektir. Commit bağlantıları gerçek kaynak kodunu gösterir; zincir üstü onay veya AI kararı değildir.</p>
        <ol className="mt-5 grid gap-4">
          {project.milestones.map((milestone) => (
            <li key={milestone.index} className="neu p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold">{milestone.index + 1}. {milestone.name}</h3>
                <span className="text-sm font-semibold">{demoMon(milestone.targetWei)} hedef · {demoMon(milestone.minimumWei)} minimum</span>
              </div>
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted">
                {milestone.criteria.map((criterion) => <li key={criterion}>{criterion}</li>)}
              </ul>
              <a className="mt-5 inline-block text-sm font-semibold underline underline-offset-4" href={milestone.evidenceUrl} target="_blank" rel="noopener noreferrer">
                GitHub commit kanıtı ↗
              </a>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
