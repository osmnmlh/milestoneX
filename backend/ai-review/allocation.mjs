import { ReviewError } from './review.mjs';

const invalid = () => { throw new ReviewError(400, 'INVALID_ALLOCATION_INPUT'); };
const UINT256_MAX = (1n << 256n) - 1n;
function wei(value) {
  // The only limit is the native EVM uint256 representation, not campaign policy.
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]{0,77})$/.test(value)) invalid();
  const n = BigInt(value);
  if (n > UINT256_MAX) invalid();
  return n;
}

export function suggestAllocation(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.phases) ||
      input.phases.length < 1 || input.phases.length > 50 ||
      !Number.isSafeInteger(input.preferredMilestone)) invalid();
  const amount = wei(input.amountWei);
  if (amount === 0n) invalid();
  const seen = new Set();
  const rows = input.phases.map(p => {
    if (!p || !Number.isSafeInteger(p.milestone) || p.milestone < 0 ||
        seen.has(p.milestone) || !['positive','negative','unknown'].includes(p.evidenceStatus)) invalid();
    seen.add(p.milestone);
    const minimum = wei(p.minimumWei), funded = wei(p.fundedWei);
    return { milestone: p.milestone, minimum, funded, gap: minimum > funded ? minimum-funded : 0n,
      evidenceStatus: p.evidenceStatus, allocation: 0n };
  });
  const preferred = rows.find(p => p.milestone === input.preferredMilestone);
  if (!preferred) invalid();
  // No automatic financial decision: first fill the investor's chosen phase's disclosed gap,
  // then other phases' gaps in milestone order, then put any surplus in the chosen phase.
  // Evidence status is displayed as context, never treated as a verified success score.
  let remaining = amount;
  const order = [preferred, ...rows.filter(p=>p !== preferred).sort((a,b)=>a.milestone-b.milestone)];
  for (const row of order) {
    const take = row.gap < remaining ? row.gap : remaining;
    row.allocation += take;
    remaining -= take;
  }
  const surplus = remaining;
  preferred.allocation += surplus;
  return { chainId:10143, advisoryOnly:true, algorithm:'minimum-gaps-then-preferred-v1',
    amountWei:amount.toString(), preferredMilestone:preferred.milestone,
    surplusWei:surplus.toString(),
    phases:rows.map(p=>({milestone:p.milestone, minimumWei:p.minimum.toString(), fundedWei:p.funded.toString(),
      gapWei:p.gap.toString(), suggestedWei:p.allocation.toString(), evidenceStatus:p.evidenceStatus,
      exceedsMinimum:p.funded+p.allocation>p.minimum})),
    note:'Örnek testnet dağılımıdır. Hedefler üst sınır değildir. Kanıt durumu doğrulanmış başarı anlamına gelmez. Yatırımcı tutarları değiştirir; geliştirici kabul etmeden anlaşma ve ödeme oluşmaz.' };
}
