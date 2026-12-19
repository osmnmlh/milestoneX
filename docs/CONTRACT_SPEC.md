# Contract specification — v1 target (decision freeze)

**Status:** Product decisions frozen 2026-12-19. `contracts/src` now implements v1 (native MON; MockUSD, permit and `ProjectRights` removed) with 27 Foundry tests. Not yet audited by a human reviewer and not deployed. Native Monad testnet MON (chain 10143); no MockUSD or permit in the new payment flow.

## Core rules
- Each project has isolated escrow and rights state. Factory is discovery only.
- **No monetary funding cap:** project and milestone budgets are goals/minimums, never maximums. A 100 MON phase may receive 300 MON; investors choose any positive amount they can afford and founder accepts exact terms. The demo uses small amounts because faucet balance is limited, not because the protocol caps funds.
- An offer specifies investor, project, exact native MON tranche amount for each phase, reserved project-right allocation, and expiry. Founder accepts before investor deposits the exact agreed total. Terms are frozen after acceptance; new commitments cannot dilute existing agreements. Offer expiry releases unused reservations.
- Rights are non-transferable testnet units, not legal shares. The total allocation cannot exceed 100% of project units, but this is not a monetary cap. Founder retains unallocated units. Earned rights persist; unused reservations are released on exit.
- Milestone evidence is a GitHub commit or demo URL with a commitment. AI report is advisory, Turkish, with positive/negative/unknown findings and sources. Report hash integrity is optional in demo; no AI or platform authority over funds. Missing AI does not block manual review.

## Payment mechanics
1. Investor funds the accepted agreement into the specific project escrow. Store each investor's exact unpaid tranches separately; never aggregate funding as power over other wallets.
2. Founder submits evidence. Review opens (120 s demo). Each investor independently approves their own current tranche or rejects and exits; silence is not approval. Approval cannot be repeated or transferred.
3. A milestone's minimum approval budget is immutable in its terms. Approvals before deadline count toward this minimum. Below threshold nothing is payable; once threshold reached, authorized tranches become irrevocably payable (including later approvals before deadline). Use individual pull/permissionless settlement, no loop over investors. Only actual payment of a tranche updates its corresponding rights atomically; revert both on failure.
4. Rejection and timeout unlock that investor's remaining unreleased, uncommitted funds to their original funding wallet. Other investors continue. If review ends without threshold, pending authorizations are void and unspent funds become refundable; failed project terminates. Founder may stop due to funding shortfall but cannot cancel payable authorizations. Outstanding authorized payments and refunds remain claimable after phase advance/termination.
5. Any finalized phase may advance after review expiry; approved payable tranches can be settled later. No next-phase payout before its independent approval conditions. Review and offer expiry use block.timestamp.
6. Store amounts in wei, exact integer agreed allocations. Ensure escrow liabilities are conserved, never use total native balance as an entitlement. No owner sweep, no private keys. Use checks-effects-interactions and reentrancy guard; native MON call or pull payments as appropriate. Rights vest proportional to actual agreed paid capital per investor using cumulative precision math.

## Dynamic voluntary exit (D45)
- Apply only to an optional voluntary exit while project is active and outside review. For 3 phases: 5%, 3%, 1% of the investor's **uncommitted remaining principal**; for N > 1, rateBps = 500 - floor(400 * phaseIndex / (N - 1)), zero-based; single phase 500 bps. Fixed terms are disclosed before funding. Use Math.mulDiv for fee calculation, then refund = uncommitted - fee. The founder receives a separately tracked claim for the fee; it does not mint rights. No deductions from payable claims or already vested rights.
- Protected exit paths (rejection in review, review timeout, delivery missed, threshold failed, founder/project cancellation) have zero fee. Derive reason from contract state, not caller-provided labels; preserve already payable claims. No second AI or arbitration. Emit exit/refund/fee accounting events and prevent repeat withdrawal. Include tests for 5/3/1 rates, zero-fee paths, rounding and conservation.
- Backend `/exit-quote` is an illustrative preview only. Actual settlement must use contract state, not the backend.

## Demo
0.1 MON and 0.01 MON are examples only. Prepare fresh campaigns before recording; configurable funding and phase submission deadlines (D5). Demo both approved tranche + vested rights, and investor exit/refund while another continues. Show actual explorer links.

## Required acceptance tests
- Unlimited target overfunding; exact offer/deposit; expired or unauthorized offer; immutable terms and no dilution; reservations cannot exceed allowed rights; reject/expiry release only unused rights.
- Separate investor approvals; no whale control; minimum threshold; deadline equality; later individual approvals; partial refunds; duplicate vote/settlement/refund; founder termination cannot erase payable claim.
- No payout before threshold; failed transfer rolls back rights; individual settlement/refund and outstanding claim after phase advance; liability invariant paid + refunded + owed/locked <= deposited; actual amounts and ratios, rounding.
- Re-export ABI and notify frontend; verify native testnet deploy with real tx IDs. Until then v0 code/tests/ABI are historical and must not be presented as v1.

See `docs/DECISIONS.md` (D2–D44). AI service lives in `backend/ai-review/` (#24); contract anchoring is a separate integration task.


## v1 implementation notes (contracts/src/MilestoneEscrow.sol)
- One escrow per project holds the rights ledger too (`rightsOf`, `founderUnallocated`); units are parts per 1,000,000 (`RIGHTS_TOTAL`). No transfer functions exist.
- Each offer is its own position (`id`), refunds always go to the funding wallet (D33). Flow: `propose` → founder `accept` (reserves rights) → investor `fund(id)` with the exact total. `closeOffer` releases an unfunded reservation (investor/founder any time, anyone after expiry).
- Funding is open until `fundingDeadline` or founder `startWork()`. `submitMilestone(uri, hash)` opens a review of `reviewWindow` seconds; `approve(id)` counts only while `block.timestamp < reviewEnd`; `reject(id, reason)` exits fee-free; `finalizePhase()` (anyone, `>= reviewEnd`) passes the phase iff `phaseApproved >= minApprovals[phase]`, otherwise the project is `Failed`.
- `settle(id, phase)` is permissionless, pays one approved tranche once the threshold is met and vests `mulDiv(rights, paid, total)` atomically (transfer failure reverts both). Claims survive phase advance, failure, stop and exit.
- `exit(id)`: fee-free if the project ended or a phase passed without the investor's approval (reason derived from state); otherwise the D45 fee on uncommitted principal, `feeBps(phase) = 500 - floor(400 * phase / (N - 1))` (single phase 500). Fees accrue for `claimFees()` (founder) and mint no rights. Not available during review (use `reject`).
- Phases: 1–12. `markDeliveryMissed()` fails the project after a missed submission deadline; `stopProject()` (founder, outside review) cancels it.
- Conservation: `balance == totalDeposited - totalPaid - totalRefunded - feesClaimed` is asserted in tests and a 512-run fuzz test.
- Not implemented here: AI report hash anchoring (D35, separate task), UI/ABI migration (web still imports legacy ABIs; v1 ABIs are exported to `apps/web/src/abi/v1/`).

### Audit notes (automated review, 2026-12-19) — fixed and known limits
- Fixed: `exit()`/`_exit` now require a **Funded** position (an unfunded offer could drain the escrow); offers must expire by `fundingDeadline` and anyone may close them once funding ends; submit deadlines need at least `2 × reviewWindow` spacing so a late `finalizePhase` cannot starve the next submission.
- Known limit (design): a founder wallet that rejects MON blocks `settle`/`claimFees` for committed tranches. Use an EOA founder for the demo.
- Known limit (design): a founder-controlled sock-puppet investor can satisfy a minimum approval budget; the threshold protects against honest-but-inattentive majorities, not a hostile founder. Do not claim otherwise in the pitch.
- Open for @osmnmlh: voluntary-exit fee (5%) also applies before work starts; reject/silence-then-exit is fee-free by D45 design.
