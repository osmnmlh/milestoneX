# MilestoneX hackathon demo · AI evidence review

Standalone Node.js 20+ HTTP service. No dependencies, no wallet/private keys and no payment authority. It reads a **public** GitHub commit diff using GitHub's API, sends bounded evidence to a configured Google Gemini model and generates a Turkish advisory report (positive, negative, unknown). It does not execute any code, access private repositories, inspect arbitrary demo links, or verify whether tests really passed.

## Run locally
Copy .env.example to .env and set REVIEW_SERVICE_TOKEN to a long random server-only secret, GEMINI_API_KEY to your Google AI Studio key and GEMINI_MODEL (default gemini-3.5-flash-lite) to a model available in your account supporting structured output.
```sh
cd backend/ai-review
npm test
node --env-file=.env server.mjs
```
The service listens on 127.0.0.1:8787 by default. Configure HOST and FRONTEND_ORIGINS for deployment behind HTTPS; never put the token or API key in browser code. A platform server must derive project, milestone, criteria and evidence URL from the authenticated campaign/agreement and check the milestone proof on-chain before requesting a report. Do not expose raw POST as a founder-controlled form. Use persistent storage for reports if deploying. Only public commit evidence is supported; do not send confidential information or secrets.

## Integration
POST /reviews (Authorization: Bearer <service token>, Content-Type: application/json). Request example (illustrative, replace with real project and commit):
```json
{
  "project": "0x1111111111111111111111111111111111111111",
  "milestone": 0,
  "criteria": ["Cüzdan bağlantısı", "Testler"],
  "evidenceUrl": "https://github.com/OWNER/REPO/commit/0123456789012345678901234567890123456789"
}
```
201 returns hash, hashAlgorithm, report and canonicalJson; 200 returns the existing report on an identical retry. The first report published for an escrow/milestone/full commit is fixed; changed criteria for the same context return 409 REPORT_ALREADY_PUBLISHED. A different commit has a separate review. GET /reviews/<hash> returns the same committed bytes, or 404 if absent. Both require platform auth. Display findings and limitations as plain text (not HTML), with server-generated source links; no AI approval badges. 422 EVIDENCE_UNAVAILABLE means no readable public diff; 503 AI_UNAVAILABLE/AI_REPORT_INVALID means the model failed or provided invalid output. Never substitute an invented result.

The commitment is SHA-256 over the **exact UTF-8 canonicalJson string**, returned as 0x-prefixed bytes32. It binds chain ID 10143, escrow address, milestone index, evidence digest and findings. Verify by hashing these exact bytes; do not reserialize JSON. The optional v1 reporter wallet can publish this hash with publishReport(phase, onChainEvidenceHash, reportHash). No blockchain writes are performed by this service. An immutable file and a matching digest are not proof of authorship or factual truth; an authorized publisher must bind the hash to its milestone, and investors must still decide independently.

## Threat model / remaining work
- Fixed GitHub domain/path, full SHA and redirect rejection reduce arbitrary fetch risks. Untrusted diff text is separated from instructions; model output is schema checked and evidence references use exact file paths and can only point to fetched files. Prompt injection can still produce misleading claims; this is advisory.
- Report creation is server-token protected, not a public upload/edit endpoint. Exact bytes are stored write-once under digest with integrity verification. A write-once context index prevents replacement through the API for a given escrow/milestone/commit. It does not prove that supplied criteria match the agreement, or defend against a compromised operator or storage.
- The MVP reviews a bounded diff only (up to 12 files and 3,000 chars per patch); no claim of exhaustive verification. No demo URL verification, automatic contract writes, criteria validation against an agreement, or deployed service yet. Add these with contract and frontend owners after decisions.
- Automated tests use fake upstream responses; no live Gemini call or real blockchain transaction is asserted.

## Optional allocation suggestion (D38/D40/D43)
Authenticated POST /allocations accepts amountWei (positive decimal integer string), preferredMilestone (index) and phases (array of milestone index, minimumWei, fundedWei, evidenceStatus: positive/negative/unknown). Platform caller obtains real phase amounts and evidence status from chain and published reports; missing evidence is unknown. The deterministic helper fills the selected phase's funding gap, then other disclosed gaps in order; surplus goes to the selected phase. An investor may override the suggestion. No application-level funding cap; native EVM uint256 representation and actual wallet balance apply. No actual deposit, rights change, suitability claim or prediction. This helper is separate from the AI evidence report, not a second AI model.

## Voluntary exit quote (D45, #32)
Authenticated POST /exit-quote accepts zero-based phaseIndex, phaseCount, reason (voluntary, rejected, review_timeout, delivery_failed, minimum_failed, founder_cancelled), and uncommittedWei (decimal wei string). Returns rateBps, penaltyWei and refundWei. For three phases the voluntary rates are 5%, 3%, 1%; protected exits have 0%. This is an advisory calculation: the platform server must obtain actual agreement status and uncommitted funds from the contract, which is the only authority for settlement. Never pass an investor-supplied reason as an authoritative state. Contract enforcement is pending v1 implementation.

## Frontend handoff (no frontend or contract edits required)

Browser-only API, no secret:
- GET /public/review?project=0x...&milestone=0&evidenceUrl=<encoded full commit URL> — returns the exact published report; 404 means no report for this exact proof.
- POST /public/allocations — allocation preview, same request/response as /allocations.
- POST /public/exit-quote — exit preview, same request/response as /exit-quote.

Copy `frontend-client.mjs` and `frontend-client.d.mts` together into the web app's `src/lib/`. In web `.env.local` set `NEXT_PUBLIC_AI_REVIEW_URL=http://localhost:8787`. Only the URL is public; never expose the service token or model key. Browser origin must match the service FRONTEND_ORIGINS allowlist. CORS is not authentication: the public routes intentionally expose public proof reports and stateless arithmetic only.

```ts
import { createAIClient } from "@/lib/frontend-client.mjs";

const ai = createAIClient(process.env.NEXT_PUBLIC_AI_REVIEW_URL ?? "http://localhost:8787");

// escrow, milestoneIndex and evidenceUrl come from the actual campaign and proof.
const result = await ai.getReview({ project: escrow, milestone: milestoneIndex, evidenceUrl });
// result === null: "AI raporu henüz mevcut değil"; other errors: "AI incelemesi kullanılamıyor".
// Render result.report.findings, result.report.limitation, result.report.note and result.hash.
// No report is an advisory state, not a blocker for investor approval.

const allocation = await ai.suggestAllocation({
  amountWei: "300000000000000000", preferredMilestone: 0,
  phases: [{ milestone: 0, minimumWei: "100000000000000000",
    fundedWei: "0", evidenceStatus: "unknown" }]
});
```

Demo operator: after checking campaign criteria and current evidence against the chain, save the trusted request JSON above as a local file outside the repo. From the service directory:

```sh
# Load REVIEW_SERVICE_TOKEN securely in your local shell; don't commit the value.
curl --fail-with-body http://localhost:8787/reviews \
  -H "Authorization: Bearer $REVIEW_SERVICE_TOKEN" \
  -H 'Content-Type: application/json' --data-binary @/path/to/trusted-review.json
```

The frontend retrieves it immediately using the same escrow, milestone and commit. No browser-triggered model calls: only the trusted platform/operator publishes. Use the real campaign and proof; the sample amounts are testnet-only. The operator must handle the upstream errors; show unavailable rather than fabricate a report. The operator can optionally anchor the hash through the v1 reporter wallet; the backend never signs or broadcasts.

## Live Gemini smoke test

The service uses Google Gemini Interactions API (v1beta, revision 2026-05-20), with structured JSON output, no stored interaction, and the existing independent evidence validation. Frontend endpoints and report schema are unchanged. No OpenAI key is needed.

Set `GEMINI_API_KEY` and optionally `GEMINI_MODEL` in the ignored `.env` file. Run:

```sh
node --env-file=.env smoke-gemini.mjs
```

This makes one real model request with synthetic diff data, validates the resulting findings, and prints only the result status; it does not publish a report or touch Monad. Standard `npm test` does not require credentials and uses simulated upstream responses. Actual milestone publication still requires a verified public GitHub commit and platform authorization. Do not commit credentials or put them in browser environment variables.

## One-command operator publication (real Monad testnet)

In backend `.env` add the **real factory deployment address** and, if needed, RPC/service URL:

```dotenv
MONAD_FACTORY_ADDRESS=
MONAD_TESTNET_RPC=https://testnet-rpc.monad.xyz
AI_REVIEW_URL=http://127.0.0.1:8787
```

Save the campaign's agreed, human-reviewed acceptance criteria as a local JSON array of strings (outside the repo). Start the backend in one terminal, and in another run:

```sh
node --env-file=.env publish-review.mjs ESCROW_ADDRESS 0 /path/to/criteria.json
```

The command checks chain ID 10143, factory membership, current review phase, review deadline and nonzero on-chain evidence commitment. It takes the full public commit URL from the actual v1 escrow, not from browser input. It publishes via the protected backend and retrieves the same exact hash/bytes via the frontend client. It prints the arguments for optional reporter-wallet anchoring; it never broadcasts a transaction. Criteria are still reviewed manually: the v1 protocol does not store their text. The raw token-protected API remains operator-only. If an on-chain anchor already exists, the command refuses to generate a replacement when the matching report is unavailable.

The web UI already includes ReviewNotice and the API client; set `NEXT_PUBLIC_AI_REVIEW_URL` and keep the backend running with the correct origin. If the frontend runs on a different machine, deploy or expose the service through a trusted HTTPS endpoint (never use localhost across machines). The web team's v1 transaction migration remains separate. Use small testnet amounts and run the operator command promptly once review opens.

## Live end-to-end rehearsal (no chain writes)

```sh
node --env-file=.env smoke-e2e.mjs
```

This uses an actual public OpenZeppelin commit, live GitHub and Gemini calls, an isolated temporary backend and the exact frontend API client. It verifies publication, retrieval and report digest, then deletes the temporary report. The zero address is a rehearsal sentinel only; it does not represent a Monad deployment. The real campaign test requires a deployed v1 escrow and a public full commit proof. A private GitHub repository cannot be reviewed by this MVP.

