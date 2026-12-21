# MilestoneX

**What happens when two backers fund the same project, but only one believes the second milestone is complete?**

MilestoneX is a **Monad Blitz Kayseri v2 hackathon demo** of milestone crowdfunding on Monad Testnet. Alice can keep funding the work. Bob can reject the evidence, reclaim his unspent MON and keep the units he already earned. Neither backer can authorize a payment for the other.

## Follow the money

In the [three-milestone Solidity test](contracts/test/MilestoneEscrow.t.sol), Alice and Bob deposit a combined **0.100 test MON**. Both approve the first delivery. At the second, Bob exits. Alice's approval covers the required minimum, so the project can continue.

| At completion | Test MON | Vested test units |
| --- | ---: | ---: |
| Founder receives | 0.068 | — |
| Bob claims a refund | 0.032 | 80 |
| Alice completes all three phases | — | 600 |
| Escrow balance | 0.000 | — |

Run the scenario locally with Git and Foundry. It needs no wallet, API key or testnet balance.

```sh
git submodule update --init --recursive
cd contracts
forge test --match-test test_DemoPaymentAndProtectedExitThroughCompletion -vv
```

## Trace a decision from evidence to payment

1. **Agree on terms.** The founder accepts individual offers. Each backer deposits native test MON into the [project escrow](contracts/src/MilestoneEscrow.sol).
2. **Review the work.** The founder submits evidence. The optional [AI reviewer](backend/ai-review/README.md) compares a public GitHub commit diff with milestone criteria. It cannot run the tests or authorize a payment.
3. **Check two conditions.** Has the phase reached its minimum approved budget? Did this particular backer approve? Settlement requires both.
4. **Settle atomically.** A single transaction pays the founder and vests the backer's units in [ProjectRights](contracts/src/ProjectRights.sol). A failed settlement reverts both changes.

A useful edge case for reviewers is a phase that clears its minimum while one backer stays silent. Trace that backer's balance through `settle` and compare it with an explicit rejection in the [contract specification](docs/CONTRACT_SPEC.md).

## Why Monad?

The [factory](contracts/src/ProjectFactory.sol) creates a separate escrow and rights ledger per campaign. Payments for unrelated projects can touch independent state, giving Monad opportunities for parallel execution. The [measurement guide](docs/measurements/README.md) explains how to inspect testnet receipts and the limits of client-side timing.

## Explore the demo

- [Run the web app](apps/web/README.md) to inspect campaign state or follow the [wallet rehearsal](docs/DEMO.md).
- [Explore five sample projects](demo-projects/README.md) with milestone criteria and public commit evidence.
- [Read the design decisions](docs/DECISIONS.md) for refund rules, timing and trade-offs.

**Testnet only.** The contracts have not undergone an independent human audit. Units are non-transferable demo records with no legal equity rights. Use disposable test wallets. Keep signing keys, service tokens and provider credentials out of Git and all `NEXT_PUBLIC_*` variables.

## Historical deployments

These Monad Testnet records (chain ID `10143`) document the December 2026 rehearsal. Funding windows have expired. Use a fresh campaign for a new funding walkthrough.

| Contract | MonadVision address | Creation transaction by block | Fee (test MON) |
| --- | --- | --- | ---: |
| ProjectFactory | [`0x69D16305ec09435F2c3F13445fe31C2B40BFdEbc`](https://testnet.monadvision.com/address/0x69D16305ec09435F2c3F13445fe31C2B40BFdEbc) | [89485534](https://testnet.monadvision.com/tx/0x4e68d44adfa2fbee27ec326a4137fedce8a718e023e44ec15c32ef111c5f4e09) | 0.4251124 |
| MileStoneX A · escrow | [`0xD4B042cf38dcE11cc6Ed9a621C2BA76d5Ae9b693`](https://testnet.monadvision.com/address/0xD4B042cf38dcE11cc6Ed9a621C2BA76d5Ae9b693) | [89485672](https://testnet.monadvision.com/tx/0xebec2d5beeedf99572ae596630e92e4e9ea7da16ab9cb1387a1721b34f12a22e) | 0.3476946 |
| A · ProjectRights | [`0xE3Fe1Ad7AA3c3A66bE72BF9a5d55F3979e4bA4aF`](https://testnet.monadvision.com/address/0xE3Fe1Ad7AA3c3A66bE72BF9a5d55F3979e4bA4aF) | Created with A | Included |
| MileStoneX B · escrow | [`0xB7fB964D01Bf815975C9932C87705060a9929783`](https://testnet.monadvision.com/address/0xB7fB964D01Bf815975C9932C87705060a9929783) | [89489139](https://testnet.monadvision.com/tx/0x8e94585f44885f91d865614d439d8374e138bbc47ef4d7dd22489a9c3d886696) | 0.3457241 |
| B · ProjectRights | [`0x2f3bA7953337C070664Ee71482f6b725a0b2F8B5`](https://testnet.monadvision.com/address/0x2f3bA7953337C070664Ee71482f6b725a0b2F8B5) | Created with B | Included |
