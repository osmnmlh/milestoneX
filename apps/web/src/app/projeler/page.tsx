import type { Metadata } from "next";
import { DemoCatalog } from "@/components/home/DemoCatalog";
import { ProjectList } from "@/components/home/ProjectList";

export const metadata: Metadata = { title: "Projeler · MilestoneX" };

export default function ProjelerPage() {
  return (
    <>
      <DemoCatalog />
      <ProjectList />
    </>
  );
}
