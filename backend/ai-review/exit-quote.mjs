import { ReviewError } from './review.mjs';

const MAX_UINT256 = (1n << 256n) - 1n;
const reasons = new Set(['voluntary','rejected','review_timeout','delivery_failed','minimum_failed','founder_cancelled']);
const invalid = () => { throw new ReviewError(400, 'INVALID_EXIT_INPUT'); };

// Phase index is zero-based. 3 phases: 500, 300, 100 bps.
export function exitRateBps(phaseIndex, phaseCount) {
  if (!Number.isSafeInteger(phaseCount) || phaseCount < 1 ||
      !Number.isSafeInteger(phaseIndex) || phaseIndex < 0 || phaseIndex >= phaseCount) invalid();
  if (phaseCount === 1) return 500;
  return Number(500n - 400n * BigInt(phaseIndex) / BigInt(phaseCount - 1));
}

export function quoteExit(input) {
  if (!input || typeof input !== 'object' || !reasons.has(input.reason) ||
      typeof input.uncommittedWei !== 'string' || !/^(0|[1-9][0-9]{0,77})$/.test(input.uncommittedWei)) invalid();
  const remaining = BigInt(input.uncommittedWei);
  if (remaining > MAX_UINT256) invalid();
  const scheduleBps = exitRateBps(input.phaseIndex, input.phaseCount);
  const rateBps = input.reason === 'voluntary' ? scheduleBps : 0;
  const penalty = remaining * BigInt(rateBps) / 10000n;
  return { advisoryOnly:true, phaseIndex:input.phaseIndex, phaseCount:input.phaseCount,
    reason:input.reason, rateBps, uncommittedWei:remaining.toString(),
    penaltyWei:penalty.toString(), refundWei:(remaining-penalty).toString(),
    note:'Sadece taahhüt edilmemiş kalan fon için tahmini iade. Gerçek tutar kontrattan doğrulanmalıdır.' };
}
