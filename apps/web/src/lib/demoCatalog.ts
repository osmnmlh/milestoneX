import catalog from "../../../../demo-projects/catalog.json";
import { formatEther } from "viem";

// Canonical catalog shared with the deployment/evidence tooling. Never use it as chain state.
export const demoProjects = catalog.projects;
export function findDemoProject(slug: string) {
  return demoProjects.find((project) => project.id === slug);
}

export function demoMon(wei: string) {
  return formatEther(BigInt(wei)).replace(".", ",") + " MON";
}
