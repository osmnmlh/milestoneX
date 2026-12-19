# Team decisions

Agents: if a decision you need is `OPEN`, **stop and ask the human** (see AGENTS.md → Decision
protocol). Record answers here: status `DECIDED`, date/time, who decided, one-line rationale.
"Current draft" = what the v0 code/scaffold does today, NOT a decision.

| ID | Question | Options | Current draft | Status |
|---|---|---|---|---|
| D4 | Rights split | investor pool vs founder pool (e.g. 20/80, 30/70) | 2,000 / 8,000 units (20/80) | OPEN |
| D8 | Create-project UI in MVP? | pre-deployed campaigns only (MVP) / build form | pre-deployed (Deploy.s.sol); form issue closed as MVP-out | OPEN |
| D10 | Evidence format for milestones | free URL + keccak hash / GitHub commit URL required / IPFS | URL + keccak256(URL) | OPEN |
| D11 | Dispute / arbiter in MVP? | none (P2) / simple arbiter address | none | OPEN |
| D13 | Video narration language & legal framing line | TR / EN / TR + EN subtitles; "testnet project-right units, not equity" wording | EN narration | OPEN |
| D14 | Parallel-pools / gas measurement in the video? | short segment with real numbers / one slide / skip | none | OPEN |
| D15 | Video production | screen recording + voice-over / recording + subtitles only; tool (OBS, ScreenStudio, CapCut…); who narrates | none | OPEN |
| D16 | Which flows appear in the video | happy path + reject/refund (rec.) / happy path only | both | OPEN |

## Removed
- D6, D7 (audience QR onboarding & gas drip) — QR / live audience plan dropped; presentation is a 3-min video.

## Decided
- D36 · Platform prepares the AI report; founders cannot edit the published report · Osman · 2026-12-19 · AI remains advisory; enforceable implementation and independent review remain pending.
- D9 · Oversubscription is allowed: investment may exceed the campaign funding target; e.g. with 90 MON funded against a 100 MON target, a 20 MON investment may be accepted in full · Osman · 2026-12-19 · Supersedes the previous accept-only-remaining decision. Excess-funding milestone allocation, rights, refunds, any upper limit and impact on existing agreements remain OPEN; implement only after terms are agreed.
- D5 · DECIDED · Demo review window 120 seconds (Osman, 2026-12-19). Funding closes 2 hours after campaign start. Submission deadlines are 3, 5 and 7 hours from the same start (GoktugFerdi, 2026-12-19 09:37 UTC). Keep the existing rehearsal schedule and allow time for review between submissions.
- D33 · Refunds are withdrawable only to the wallet that funded the investment · Osman · 2026-12-19 · Investor-controlled return destination.
- D34 · AI report must present positive and negative findings with evidence links and state when evidence is insufficient; AI remains advisory · Osman · 2026-12-19 · Reduce investor manipulation risk; this does not guarantee factual accuracy.
- D35 · Record a commitment/hash of the AI report on Monad for later integrity checks; show in demo if implementation is ready · Osman · 2026-12-19 · A matching hash proves integrity of the committed bytes, not correctness or independent review.
- D30 · AI reviews milestone evidence and produces an investor-friendly advisory report; each investor retains the final release decision · Osman · 2026-12-19 · AI cannot independently authorize payment; anti-manipulation design pending.
- D31 · When the milestone minimum budget is reached, individually approved portions become payable; subsequent individual approvals also become payable separately · Osman · 2026-12-19 · Per-investor settlement implementation and edge cases pending.
- D32 · Investor proposes contribution amount and project-right allocation; founder accepts agreed terms before funding · Osman · 2026-12-19 · Agreement and funding implementation pending; project rights are testnet units, not legal equity.
- D1 · Name **MilestoneX**; web hero tagline in Turkish "Sözlere değil, ilerlemeye fonla." (EN pitch line stays "Fund progress, not promises") · Emirhan · 2026-12-19 · Web owner asked for the name first, then its description, on the landing page.
- D12 · Light mode, Mercury-inspired: warm off-white canvas, white bento cards, deep ink text, single indigo accent (#5266EB), Inter Tight (display) + Inter (text), lucide line icons (SF Symbols feel), soft fade/lift transitions · Emirhan · 2026-12-19 · Web owner's preference; bento-grid layout.
- D28 · Web UI language: **Turkish** · Emirhan · 2026-12-19 · Web owner's request. (Video narration language is still D13.)
- D25 · Milestone minimum budget: individually approved funds remain locked until threshold is met; if not met by deadline, investors may reclaim funds · Osman · 2026-12-19 · Supersedes immediate-release portion of D20. Exact threshold and deadline handling require specification.
- D26 · Milestone evidence includes a GitHub commit or demo link, visible before investor approval; integrate an AI review mechanism · Osman · 2026-12-19 · AI authority, evidence, integration and failure policy remain OPEN.
- D27 · Each investment starts with investor offer and founder acceptance of agreed funding and project-right terms; as milestones are completed and investor-approved payments are released, corresponding rights vest automatically · Osman · 2026-12-19 · Negotiation and precision mechanics require specification; testnet units are not legal equity.
- D29 · The team shares 200 native Monad testnet MON across all wallets, including gas. Keep investments and transaction amounts small, minimize paid transactions and reserve funds for the final demo. See [AGENTS.md](../AGENTS.md#monad-rules--non-negotiable) for operating guidance. · GoktugFerdi · 2026-12-19 · Limited testnet funds must cover development through recording.
- D22 · Founder specifies a minimum budget for each milestone, visible to backers before funding · Osman · 2026-12-19 · Funding threshold behavior and interaction with immediate individual release need design before implementation.
- D23 · Investor history: use clearly labeled mock investors and simulated project/milestone history in the hackathon demo; real on-chain history is post-MVP · Osman · 2026-12-19 · Illustrate future portfolio without presenting fixtures as real data.
- D24 · Investors can choose a reason when rejecting a milestone (e.g. incomplete delivery or changed goals) · Osman · 2026-12-19 · Give founders actionable feedback; storage and privacy design pending.
- D19 · No investor response: their funds remain locked during the review; after the deadline the investor may reclaim their own unreleased funds · Osman · 2026-12-19 · Prevent silent approval.
- D20 · An investor's approval authorizes only that investor's milestone portion; release awaits the minimum milestone budget threshold (superseded by D25) · Osman · 2026-12-19 · Individual control. Rights accounting and milestone progression require implementation and tests.
- D21 · If investors withdraw, the founder may stop the project; remaining unreleased funds become refundable to the respective investors · Osman · 2026-12-19 · Avoid forcing the founder to continue with insufficient funding.
- D18 · A project may continue with remaining investors after an investor rejects and withdraws their unreleased funds · Osman · 2026-12-19 (Europe/Istanbul; exact time not recorded) · Investor withdrawal does not cancel everyone else's participation. Implementation pending; funding shortfall and milestone settlement mechanics remain OPEN.
- D17 · An investor who rejects a milestone can reclaim their own remaining unreleased funds; earlier payments remain released · Osman · 2026-12-19 (Europe/Istanbul; exact time not recorded) · Investor controls their own funds. Implementation pending. Precise settlement mechanics remain OPEN.
- D3 · Individual investor approval: each investor independently authorizes release only from their own funded balance for each milestone; no majority may release another investor's funds · Osman · 2026-12-19 (Europe/Istanbul; exact time not recorded) · Prevent large investors from controlling other investors' money. Implementation and ABI changes pending. Precise settlement mechanics remain OPEN; ask Osman before deciding.
- D2 · Native testnet MON · Osman · 2026-12-19 (Europe/Istanbul; exact time not recorded) · Available test MON is sufficient for the demo; no separate mock token faucet. Implementation and ABI changes pending.
