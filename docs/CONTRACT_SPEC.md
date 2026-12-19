# Contract specification

> **2026-12-19 karar güncellemesi:** Hedef finansman varlığı native testnet MON. Her yatırımcı kendi payına onay verir; minimum aşama bütçesi dolana kadar fon kilitli kalır ve süre sonunda eşik sağlanmazsa yatırımcı iade alabilir. Ödeme gerçekleştiğinde önceden karşılıklı kabul edilen anlaşmaya göre yatırımcı hakları otomatik güncellenir. Aşama kanıtı ve AI incelemesi planlanır; AI yetkisi henüz kararlaştırılmadı. Aşağıdaki MockUSD, çoğunluk oylaması ve eski dağıtım akışları mevcut eski uygulamayı anlatır; yeni kararlarla uyumlu değildir. Kod, test, ABI ve demo henüz uyarlanmadı.


**Legacy v0 test coverage (#2).** 28 local Foundry tests cover the MockUSD implementation,
including two 512-run fuzz tests. The three-backer test checks actual payouts, refunds and
rounding after zero, one or two releases. Deadline tests cover funding, submission and review.
These results do not cover native MON, individual approvals or the minimum release threshold.
Revalidate those flows after #1. Independent review is pending.

## Components
- **ProjectFactory** — discovery only (`createProject`, `getProjects`, `ProjectCreated`). Never
  touches funds or votes. `founder` must be `msg.sender`.
- **MilestoneEscrow** ("payment contract", one per project) — funding, milestones, votes,
  payouts, cancellation, pull refunds. Deploys its own ProjectRights in the constructor
  (no front-runnable init).
- **ProjectRights** ("share contract", one per project) — non-transferable units. Stores a
  monotonic `releasedCheckpoint` that only its escrow can raise. Balances are computed views.
- **MockUSD** — testnet ERC20 (6 decimals) with public `faucet()` and EIP-2612 permit.

## State machine
```
Funding ──(totalFunded == target)──▶ Active ──submitMilestone──▶ Review
Funding ──(deadline, not full: cancelExpired)──▶ Cancelled
Active  ──(submit deadline missed: cancelExpired)──▶ Cancelled
Review  ──finalize: release──▶ Active (next) | Completed (last)
Review  ──finalize: reject──▶ Cancelled
```
**finalizeMilestone (anyone):**
1. yes > 50% of totalFunded → release (any time, even after the window — never cancel a yes-majority)
2. no > 50% of totalFunded → reject (any time)
3. else only after `reviewEnd`: Majority mode → reject; Optimistic mode → release iff yes ≥ no

## Rules
- Founder cannot fund. Deposits > 0, before `fundingDeadline`. A deposit larger than the remaining
  amount is accepted only up to the remaining amount (D9). Reaching target freezes weights → Active.
- Config: milestone amounts > 0 and sum == target; `submitDeadlines[0] > fundingDeadline`,
  `submitDeadlines[i] ≥ submitDeadlines[i-1] + reviewWindow`.
- One vote per backer per milestone, weight = contribution, only during the window.
- Payout: effects → `rights.checkpointReleased(totalReleased)` → `safeTransfer(founder)`; any
  failure reverts everything (tested with a blocking token).

## Accounting
F = totalFunded, R = totalReleased, C = contribution, P = investorPool, Q = founderPool
- investorRights(a) = mulDiv(mulDiv(P, C, F), R, target)
- founderRights = mulDiv(Q, R, target)
- refund(a) = floor(C × (F − R) / F), once, only in Cancelled. Rounding dust ≤ 1 unit per backer
  stays in the escrow (documented, no admin sweep).

Example (tested): target 100, phases 30/40/30, P = 2,000, A = 60, B = 40 → after milestone 1:
A = 360, B = 240 units, founder has 30. Milestone 2 rejected → A refunds 42, B refunds 28.

## Interface (current)
Escrow: `fund(amount)`, `fundWithPermit(amount, deadline, v, r, s)`, `submitMilestone(bytes32
hash, string uri)`, `vote(bool)`, `finalizeMilestone()`, `cancelExpired()`, `claimRefund()`;
views `state, mode, founder, target, totalFunded, totalReleased, currentMilestone, backerCount,
contributionOf, refundableOf, hasVoted, getMilestones, rights`.
Events: `Funded, StateChanged, MilestoneSubmitted, Voted, MilestoneReleased, MilestoneRejected, RefundClaimed`.
Rights: `investorRights, founderRights, balanceOf, totalSupply, releasedCheckpoint`; transfers revert.
