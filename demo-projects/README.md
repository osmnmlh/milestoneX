# Five hackathon demo projects

These fictional projects give reviewers a concrete question to ask about each submission. The Node.js prototypes run locally. Their [catalog](catalog.json) describes sample terms and evidence. Read actual balances and deadlines from the deployed escrow.

| Project | What should the evidence demonstrate? |
| --- | --- |
| CodeProof | Can a reviewer check a commit and a testnet receipt? |
| CoSig Vault | Do independent vaults enforce separate approvals? |
| DealHunt Pool | Can each participant reclaim their own contribution? |
| Gradus Passport | Can a verifier detect a revoked credential? |
| TriLane | Which transactions have independent senders and targets? |

## Try the approval threshold

Each sample targets 0.10 test MON across three phases of 0.02, 0.04 and 0.04 MON. The corresponding minimums are 0.012, 0.024 and 0.024 MON. Two equal backers each approve 0.01 MON in phase one. Pause after the first approval. The budget is still short by 0.002 MON. The second approval makes both payments eligible for settlement.

This equal split differs from the [protected exit test](../README.md#follow-the-money).

## Check the evidence

Run these commands here with Node.js 20+. The final command contacts the [public evidence repository](https://github.com/osmnmlh/milestonex-demo-project).

```sh
npm test
npm run catalog
node verify-public.mjs catalog.json exported/verified-catalog.json
```

Match each commit to its [criteria](criteria/) before requesting an [advisory report](../backend/ai-review/README.md). A diff can show that a test exists. Run it to verify the outcome.

## Prepare a campaign

From `apps/web` after `npm ci`, run `node scripts/prepare-demo-seed.mjs FACTORY_ADDRESS FOUNDER_ADDRESS [REPORTER_ADDRESS]` with your own public addresses. Omit the final argument if unused. This step simulates creation on Monad Testnet. Review the plan before signing separately and confirm each deployment from its receipt.
