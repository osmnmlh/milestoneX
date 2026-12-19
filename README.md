# MilestoneX — fund progress, not promises

> **2026-12-19 karar güncellemesi:** Hedef finansman varlığı native testnet MON. Her yatırımcı kendi payına onay verir; minimum aşama bütçesi dolana kadar fon kilitli kalır ve süre sonunda eşik sağlanmazsa yatırımcı iade alabilir. Ödeme gerçekleştiğinde önceden karşılıklı kabul edilen anlaşmaya göre yatırımcı hakları otomatik güncellenir. Aşama kanıtı ve AI incelemesi planlanır; AI yetkisi henüz kararlaştırılmadı. Aşağıdaki MockUSD, çoğunluk oylaması ve eski dağıtım akışları mevcut eski uygulamayı anlatır; yeni kararlarla uyumlu değildir. Kod, test, ABI ve demo henüz uyarlanmadı.


Monad Blitz Kayseri v2 · testnet prototype · **no real securities, testnet funds only**

Backers fund a project-specific escrow. Each milestone is released by a capital-weighted backer
vote; payment and **project rights vest in the same transaction** ("rights follow money"). If the
project stops, backers pull back the unspent part pro-rata. Released money and earned rights are
final for the founder.

## Status
- `contracts/` — draft v0: ProjectFactory, MilestoneEscrow (payment), ProjectRights (share,
  non-transferable), MockUSD. **22 Foundry tests incl. fuzz pass.** Not audited, not yet deployed.
- `apps/web/` — Next.js + wagmi/viem skeleton (builds): wallet bar, project list, project page draft.
- Work is split into issues (`.github/issues/`, created on GitHub via `scripts/create-issues.sh`).
- Open team decisions: `docs/DECISIONS.md` — agents must ask before deciding these.

## Start here
1. Read `AGENTS.md`, then `docs/TEAM.md` → find your issues.
2. `cd contracts && ./setup.sh` (installs libs, runs tests)
3. `cd apps/web && cp .env.example .env.local && npm i && npm run dev`

## Deployed (Monad testnet, chain 10143)
No testnet deployment yet. From `contracts/`, run `forge build` and then
`node script/preflight.mjs` (Node 20+). Optionally append a public wallet address
to check its balance. The script only reads the public RPC and local files.
Stop on any failed check. The legacy MockUSD build is expected to fail the native
MON checks. The script checks the current demo configuration and ABI shape only.
It does not enforce a broadcast lock or verify payment behavior. Before signing,
run tests, simulate the proposed transactions and check the shared D29 budget.

| Contract | Address |
|---|---|
| MockUSD | _tbd (#C3)_ |
| ProjectFactory | _tbd_ |
| Demo campaign A | _tbd_ |
| Demo campaign B | _tbd_ |

## Docs
PRODUCT · CONTRACT_SPEC · DECISIONS · MONAD · DEMO · TEAM (all in `docs/`)
