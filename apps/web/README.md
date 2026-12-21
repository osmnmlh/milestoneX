# MilestoneX web app

The Next.js client reads Monad Testnet campaigns through wagmi and viem. Open `/projeler` to browse projects, then inspect an escrow at `/p/<escrow>`. The [demo guide](../../docs/DEMO.md) covers the separate MetaMask rehearsal.

## Start locally

From the repository root, with Node.js 20+ and npm installed, run the following in a POSIX shell.

```sh
cd apps/web
cp .env.example .env.local
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For a fork, set `NEXT_PUBLIC_FACTORY` in `.env.local` to your deployed factory and restart the dev server. Use the matching escrow addresses for `NEXT_PUBLIC_DEMO_A` and `NEXT_PUBLIC_DEMO_B`. The [original deployments](../../README.md#historical-deployments) are historical examples.

## Before connecting a wallet

Select Monad Testnet (chain ID `10143`) and check the escrow address and funding deadline. Use test MON only. Browser configuration is public. Keep [AI review credentials](../../backend/ai-review/README.md) on the server.

Run `npm run lint` and `npm run build` from this directory to check changes.
