"use client";
import { useState } from "react";
import type { Address } from "viem";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { ADDR, MilestoneEscrowAbi, MockUSDAbi, ProjectRightsAbi } from "@/lib/contracts";

const ZERO = "0x0000000000000000000000000000000000000000" as const;
const LIVE = { refetchInterval: 1500 };

/** All on-chain state the project page needs, batched and polled (~1.5 s, Monad blocks are 300 ms). */
export function useProject(escrow: Address) {
  const { address } = useAccount();
  // Optimistic vote: shown in the bars immediately, rolled back if the tx fails.
  const [optimisticVote, setOptimisticVote] = useState<{ index: number; support: boolean; weight: bigint } | null>(null);
  const e = { address: escrow, abi: MilestoneEscrowAbi } as const;

  const core = useReadContracts({
    contracts: [
      { ...e, functionName: "name" },
      { ...e, functionName: "state" },
      { ...e, functionName: "mode" },
      { ...e, functionName: "founder" },
      { ...e, functionName: "target" },
      { ...e, functionName: "totalFunded" },
      { ...e, functionName: "totalReleased" },
      { ...e, functionName: "totalRefunded" },
      { ...e, functionName: "currentMilestone" },
      { ...e, functionName: "rights" },
      { ...e, functionName: "backerCount" },
      { ...e, functionName: "fundingDeadline" },
      { ...e, functionName: "reviewWindow" },
    ],
    query: LIVE,
  });
  const r = core.data?.map((x) => x.result);
  const p = {
    name: r?.[0] as string | undefined,
    state: r?.[1] as number | undefined,
    mode: r?.[2] as number | undefined,
    founder: r?.[3] as Address | undefined,
    target: r?.[4] as bigint | undefined,
    funded: r?.[5] as bigint | undefined,
    released: r?.[6] as bigint | undefined,
    refunded: r?.[7] as bigint | undefined,
    current: r?.[8] as bigint | undefined,
    rights: r?.[9] as Address | undefined,
    backers: r?.[10] as bigint | undefined,
    fundingDeadline: r?.[11] as bigint | undefined,
    reviewWindow: r?.[12] as bigint | undefined,
  };

  const ms = useReadContract({ ...e, functionName: "getMilestones", query: LIVE });

  const rt = { address: p.rights, abi: ProjectRightsAbi } as const;
  const rightsQ = useReadContracts({
    contracts: [
      { ...rt, functionName: "founderRights" },
      { ...rt, functionName: "totalSupply" },
      { ...rt, functionName: "investorPool" },
      { ...rt, functionName: "founderPool" },
    ],
    query: { ...LIVE, enabled: !!p.rights },
  });
  const rr = rightsQ.data?.map((x) => x.result);
  const rights = {
    founderRights: rr?.[0] as bigint | undefined,
    totalSupply: rr?.[1] as bigint | undefined,
    investorPool: rr?.[2] as bigint | undefined,
    founderPool: rr?.[3] as bigint | undefined,
  };

  const me = address ?? ZERO;
  const mine = useReadContracts({
    contracts: [
      { ...e, functionName: "contributionOf", args: [me] },
      { ...e, functionName: "refundableOf", args: [me] },
      { ...e, functionName: "hasVoted", args: [p.current ?? 0n, me] },
      { ...e, functionName: "refunded", args: [me] },
      { ...rt, functionName: "balanceOf", args: [me] },
      { address: ADDR.usd, abi: MockUSDAbi, functionName: "balanceOf", args: [me] },
      { address: ADDR.usd, abi: MockUSDAbi, functionName: "allowance", args: [me, escrow] },
    ],
    query: { ...LIVE, enabled: !!address && !!p.rights },
  });
  const m = mine.data?.map((x) => x.result);
  const user = {
    address,
    contribution: m?.[0] as bigint | undefined,
    refundable: m?.[1] as bigint | undefined,
    voted: m?.[2] as boolean | undefined,
    hasRefunded: m?.[3] as boolean | undefined,
    rights: m?.[4] as bigint | undefined,
    usdBalance: m?.[5] as bigint | undefined,
    allowance: m?.[6] as bigint | undefined,
    isFounder: !!address && !!p.founder && p.founder.toLowerCase() === address.toLowerCase(),
  };

  const refetchAll = () => Promise.all([core.refetch(), ms.refetch(), rightsQ.refetch(), mine.refetch()]);

  return {
    escrow,
    p,
    milestones: ms.data,
    rights,
    user,
    loading: core.isLoading,
    notFound: !!core.data && core.data[0]?.status === "failure",
    refetchAll,
    optimisticVote,
    setOptimisticVote,
  };
}

export type ProjectData = ReturnType<typeof useProject>;
export type Milestone = NonNullable<ProjectData["milestones"]>[number];
