export type EvidenceStatus = 'positive' | 'negative' | 'unknown';
export type ReviewContext = { project: string; milestone: number; evidenceUrl: string };
export type Report = {
  hash: string; hashAlgorithm: 'sha256'; model: string; canonicalJson: string;
  report: ReviewContext & {
    schema: string; chainId: number; createdAt: string; model: string;
    evidenceHash: string; limitation: string; advisoryOnly: true; note: string;
    findings: { criterionIndex: number; criterion: string; status: EvidenceStatus;
      explanation: string; sources: { path: string; url: string }[] }[];
  };
};
export type AllocationInput = {
  amountWei: string; preferredMilestone: number;
  phases: { milestone: number; minimumWei: string; fundedWei: string; evidenceStatus: EvidenceStatus }[];
};
export type AllocationResult = {
  chainId: number; advisoryOnly: true; algorithm: string; amountWei: string;
  preferredMilestone: number; surplusWei: string; note: string;
  phases: (AllocationInput['phases'][number] & { gapWei: string; suggestedWei: string; exceedsMinimum: boolean })[];
};
export type ExitInput = {
  phaseIndex: number; phaseCount: number; uncommittedWei: string;
  reason: 'voluntary' | 'rejected' | 'review_timeout' | 'delivery_failed' | 'minimum_failed' | 'founder_cancelled';
};
export type ExitResult = ExitInput & {
  advisoryOnly: true; rateBps: number; penaltyWei: string; refundWei: string; note: string;
};
export class ReviewApiError extends Error {
  constructor(status: number, code: string);
  status: number;
  code: string;
}
export function createAIClient(baseUrl: string, fetchFn?: typeof fetch): {
  getReview(input: ReviewContext): Promise<Report | null>;
  suggestAllocation(input: AllocationInput): Promise<AllocationResult>;
  quoteExit(input: ExitInput): Promise<ExitResult>;
};
