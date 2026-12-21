# MilestoneX hackathon demo · Monad Testnet measurements

Real, reproducible measurements collected on **Monad testnet (chain ID `10143`)** against the selected **v1 native-MON contracts** (`apps/web/src/abi/v1/`).
No simulated or synthetic numbers are committed here — every metric must trace back to a real transaction hash.

## Prerequisites
1. `#3 [C3]` deployed on Monad testnet (`FACTORY_ADDRESS`, `DEMO_A_ADDRESS`, `DEMO_B_ADDRESS`).
2. 3 distinct testnet wallets funded with minimal testnet MON (respecting **D29** shared 200 MON budget).
3. Configure `scripts/.env` from `scripts/.env.example` (never commit `.env` or private keys).
4. Verify connectivity and balances (0 MON spent):
   ```bash
   cd scripts
   npm install
   npm run check:env
   ```

## Run Gas Cost Measurement (`#12 [B1]`)
```bash
cd scripts
npm run measure:gas
```
Outputs:
- `docs/measurements/gas.md`
- `docs/measurements/gas.csv`

## Run Parallel Pools Evidence (`#13 [B2]`)
```bash
cd scripts
npm run measure:parallel
```
Outputs:
- `docs/measurements/parallel.md`
- `docs/measurements/parallel.csv`

## Notes
- Monad charges the full **gas limit**, not `gasUsed`. Both are reported.
- `MAX_TOTAL_MON` enforces a hard pre-broadcast gas cap per run (D29 budget protection).
- Currency is displayed in **MON + gas units only** (no USD conversion, per `docs/DECISIONS.md` `D14`).
- `Submit→Receipt (ms)` is local client round-trip latency, **not** protocol finality.
