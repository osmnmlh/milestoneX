# MilestoneX — agent instructions

> **2026-12-19 karar güncellemesi:** Hedef finansman varlığı native testnet MON. Her yatırımcı kendi payına onay verir; minimum aşama bütçesi dolana kadar fon kilitli kalır ve süre sonunda eşik sağlanmazsa yatırımcı iade alabilir. Ödeme gerçekleştiğinde önceden karşılıklı kabul edilen anlaşmaya göre yatırımcı hakları otomatik güncellenir. Aşama kanıtı ve AI incelemesi planlanır; AI yetkisi henüz kararlaştırılmadı. Aşağıdaki MockUSD, çoğunluk oylaması ve eski dağıtım akışları mevcut eski uygulamayı anlatır; yeni kararlarla uyumlu değildir. Kod, test, ABI ve demo henüz uyarlanmadı.


Read this whole file before any change. Applies to Claude Code, Codex, Cursor and any other agent.

## Mission
Ship a genuine end-to-end **Monad testnet** MVP of MilestoneX today (Monad Blitz Kayseri v2) and a
**3-minute demo video** (pre-recorded, no live audience interaction). Scope: **MVP only**. Optimize for: execution (24%), on-chain necessity / Monad fit (20%), community
vote (20%), problem & promise (20%), originality (12%), presentation (8%). Web only — no mobile/watch.

**One-liner:** Fund progress, not promises. Capital is locked in a project-specific escrow; each
approved milestone releases payment and vests project rights in the same transaction; if the
project stops, backers reclaim the unspent part.

## ⚠️ Decision protocol (MANDATORY)
Some choices belong to the team, not to agents. They are listed in `docs/DECISIONS.md` and marked
**🟡 KARAR** in issues.

1. Before implementing an issue, read its 🟡 KARAR items and check `docs/DECISIONS.md`.
2. If a decision is still `OPEN`: **stop and ask the human** (use the AskUserQuestion tool if
   available, otherwise ask in plain text). Give 2–4 concrete options, your recommendation first,
   one line of trade-off each. Do not pick silently, do not "temporarily" assume.
3. Record the answer in `docs/DECISIONS.md` (status `DECIDED`, who, short rationale) in the same
   commit as the work that depends on it.
4. If you discover a new decision that changes scope, money flows, user-facing UX, or the
   pitch — add it to `docs/DECISIONS.md` as `OPEN` and ask. Small implementation details
   (variable names, file layout, styling within the agreed direction) you decide yourself.

## Source of truth
- `docs/PRODUCT.md` — scope & priorities (P0/P1/P2)
- `docs/CONTRACT_SPEC.md` — state machine, accounting, interface (matches `contracts/src`)
- `docs/DECISIONS.md` — open/decided team decisions
- `docs/MONAD.md` — Monad facts & why-Monad arguments (cite only real, current facts)
- `docs/DEMO.md` — 3-min video script & acceptance checklist
- `docs/TEAM.md` — who owns what
- Latest network facts: https://docs.monad.xyz/ai/current-facts

## Repo layout
```
contracts/   Foundry. src/: ProjectFactory, MilestoneEscrow v1 (native MON payment + rights ledger)
             test/: 27 tests incl. fuzz (see CONTRACT_SPEC "v1 implementation notes")
             script/: Deploy.s.sol, export-abi.sh (→ apps/web/src/abi)
apps/web/    Next.js 15 + TS + Tailwind + wagmi v2/viem. Skeleton: wallet bar, project list, project page
docs/        product, spec, decisions, monad, demo, team
.agents/skills/  task playbooks (Codex-style). .claude/skills → symlink to the same folder
.github/     issue template + issue bodies (.github/issues/*.md) + labels
```

## Commands
```bash
# contracts
cd contracts && forge fmt --check && forge build && forge test -vv
./script/export-abi.sh                       # after any ABI change (writes apps/web/src/abi/v1)
forge script script/Deploy.s.sol --rpc-url monad_testnet --account monad-deployer --broadcast
# web
cd apps/web && cp .env.example .env.local && npm i && npm run dev
npm run lint && npm run build                # must pass before PR
```
If forge cannot download solc: `--use /path/to/solc-0.8.28`.

## Monad rules — non-negotiable
**Shared testnet budget (D29).** The entire team has **200 test MON total** across all
wallets, including gas, deployments, rehearsals and demos. Keep amounts small. Use
0.01 MON per contribution and 0.1 MON per campaign as starting examples for demo
scripts and UI presets. Scale milestone amounts accordingly. These are examples,
not contract limits. Test locally first and reuse deployments where possible.
Before broadcasting, simulate and estimate fees. Check the sending wallet can cover
the value plus gas and preserve funds for the final demo. Count locked funds as
unavailable until returned. Avoid redundant writes and blind retries.

1. **Gas limit is charged, not gas used.** Frontend sets explicit gas = estimate × ~1.15
   (`apps/web/src/lib/tx.ts`). Never send huge default limits.
2. **Reserve balance:** a 2nd tx from the same EOA within ~3 blocks (~0.9 s) may be excluded or
   revert (and still pay gas), especially when balance < 10 MON. Always await the receipt before
   the next tx from that wallet; prefer one-tx flows (`fund(id)` is one tx).
3. **Time = `block.timestamp`**, never `block.number` (300 ms blocks; TIMESTAMP is 1 s granular).
4. **No `transfer()`/`send()`**; use SafeERC20 / call.
5. **One escrow + rights contract per project.** No global hot storage in fund/vote/payout paths —
   disjoint state is what lets Monad execute campaigns in parallel (part of the pitch).
6. No `eth_getProof`, no blob txs, don't rely on arbitrary historical state from full nodes.

## Engineering rules
- Solidity ^0.8.24, OpenZeppelin v5.1.0 (pinned). Custom errors, an event for every state change.
- Payment and rights checkpoint are atomic. Refunds are pull-based, once per backer. No loops over backers.
- Every contract behavior change → test. Funds/votes/rights changes → `contract-security` skill review.
- Frontend reads state from chain (no fake data). Fixture/simulated data must be visibly labeled.
- Addresses and ABIs only from real deploy/build output. Never claim an unrun test or deploy;
  paste real tx hashes. Don't present local submit→receipt timings as protocol finality or TPS.
- No real equity/investment claims: rights are non-transferable testnet units. Testnet only;
  no private keys in the repo or client.
- Hackathon rule: code written during the event; libraries/boilerplates OK, no code from our other projects.

## Workflow per issue
1. Assign yourself, create branch `<area>/<issue#>-short-name`.
2. Resolve 🟡 KARAR items (protocol above). 3. Implement smallest change + tests.
4. Run checks. 5. PR referencing the issue (`Closes #N`), include real outputs (test summary,
   tx hashes, screenshots). 6. Contract ABI changed? Run `export-abi.sh` and ping the web owners.
