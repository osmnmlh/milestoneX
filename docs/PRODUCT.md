# Product & scope — decision freeze

**Fund progress, not promises.** Student founders and indie developers negotiate project funding with backers. Native testnet MON is held in isolated project escrows. Every investor controls only their own funds.

## MVP target
1. Investor chooses exact MON amount and phase allocation; founder accepts fixed project-right terms. No monetary funding cap: targets are minimums/indicators, and a phase may receive more than planned.
2. Founder submits GitHub commit or demo evidence. AI reviews a public commit and summarizes positive, negative and unknown findings in Turkish; the report is advisory, with source references and a verifiable hash if anchored. If unavailable, investor can review evidence manually.
3. Investor approves their own tranche; minimum approved phase budget unlocks authorized claims. Actual payment and agreed rights vest atomically. An investor can reject/exit with their remaining uncommitted funds while others continue. No dilution of agreed rights.
4. Simple pre-created demo campaigns, real Monad testnet transactions, explorer links and 3-minute video. Small demo amounts are only presets; no funding cap.

## Differentiation
- Personal approval rather than whale-controlled majority.
- Negotiated fixed rights and milestone-based atomic vesting.
- Flexible funding above targets and optional testnet allocation suggestion.
- Evidence-based AI report with limitations and integrity commitment; AI has no payment authority.
- Independent escrow state fits Monad parallel execution; show only verified measurements.

- Phase-based voluntary-exit fee (5% / 3% / 1% for three phases); protected refunds have no fee. Actual enforcement pending v1 contracts.

## Scope boundaries
Testnet only. Rights are non-transferable protocol units, not legal equity or guaranteed returns. AI cannot establish truth or optimal real-world investment. No second-model pipeline, arbitration, secondary market or full project-creation form for this MVP. Clearly label mock portfolio history. See DECISIONS.md and CONTRACT_SPEC.md for exact terms. The legacy v0 contract and web ABI need migration; backend PR #25 is not yet fully integrated.

## Prior art (researched)
| Project | What it does | Gap we fill |
|---|---|---|
| Smart Invoice (Raid Guild) | escrow + milestones + arbitration, 1 client ↔ 1 provider | many backers, voting, rights |
| dannwaneri/milestone-escrow (Monad) | single client↔freelancer USDC escrow, auto-release after timeout | crowdfunding, rights, refunds |
| Milestone crowdfunding dApps (OpenPledge, Escrow Protocol…) | backer-approved releases | rights vesting with release, founder protection |
| MolochDAO ragequit | pro-rata exit from treasury | inspiration for pro-rata refund |
| Juicebox / Allo | programmable treasury / capital allocation | milestone-gated rights |
