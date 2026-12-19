# MilestoneX AI evidence review backend (#24)

Standalone Node.js 20+ HTTP service. No dependencies, no wallet/private keys and no payment authority. It reads a **public** GitHub commit diff using GitHub's API, sends bounded evidence to a configured OpenAI model and generates a Turkish advisory report (positive, negative, unknown). It does not execute any code, access private repositories, inspect arbitrary demo links, or verify whether tests really passed.

## Run locally
Copy .env.example to .env and set REVIEW_SERVICE_TOKEN to a long random server-only secret, OPENAI_API_KEY and OPENAI_MODEL to a model available in your account supporting JSON mode.
```sh
cd backend/ai-review
npm test
node --env-file=.env server.mjs
```
The service listens on 127.0.0.1:8787. Keep behind a trusted platform server; never put the token or API key in browser code. A platform server must derive project, milestone, criteria and evidence URL from the authenticated campaign/agreement and check the milestone proof on-chain before requesting a report. Do not expose raw POST as a founder-controlled form. Use persistent storage for reports if deploying. Only public commit evidence is supported; do not send confidential information or secrets.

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
201 returns hash, hashAlgorithm, report and canonicalJson. GET /reviews/<hash> returns the same committed bytes, or 404 if absent. Both require platform auth. Display findings and limitations as plain text (not HTML), with server-generated source links; no AI approval badges. 422 EVIDENCE_UNAVAILABLE means no readable public diff; 503 AI_UNAVAILABLE/AI_REPORT_INVALID means the model failed or provided invalid output. Never substitute an invented result.

The commitment is SHA-256 over the **exact UTF-8 canonicalJson string**, returned as 0x-prefixed bytes32. It binds chain ID 10143, escrow address, milestone index, evidence digest and findings. Verify by hashing these exact bytes; do not reserialize JSON. Publish the hash via a future authorized on-chain method after ABI agreement. No blockchain writes are performed by this service. An immutable file and a matching digest are not proof of authorship or factual truth; an authorized publisher must bind the hash to its milestone, and investors must still decide independently.

## Threat model / remaining work
- Fixed GitHub domain/path, full SHA and redirect rejection reduce arbitrary fetch risks. Untrusted diff text is separated from instructions; model output is schema checked and evidence references can only point to fetched files. Prompt injection can still produce misleading claims; this is advisory.
- Report creation is server-token protected, not a public upload/edit endpoint. Exact bytes are stored write-once under digest with integrity verification. It does not prevent the operator publishing a different report, nor prove that supplied criteria match the agreement.
- The MVP reviews a bounded diff only (up to 12 files and 3,000 chars per patch); no claim of exhaustive verification. No demo URL verification, contract anchoring, browser-facing API auth or deploy yet. Add these with contract and frontend owners after decisions.
- Automated tests use fake upstream responses; no live OpenAI call or real blockchain transaction is asserted.

## Optional allocation suggestion (D38/D40/D43)
Authenticated POST /allocations accepts amountWei (positive decimal integer string), preferredMilestone (index) and phases (array of milestone index, minimumWei, fundedWei, evidenceStatus: positive/negative/unknown). Platform caller obtains real phase amounts and evidence status from chain and published reports; missing evidence is unknown. The deterministic helper fills the selected phase's funding gap, then other disclosed gaps in order; surplus goes to the selected phase. An investor may override the suggestion. No application-level funding cap; native EVM uint256 representation and actual wallet balance apply. No actual deposit, rights change, suitability claim or prediction. This helper is separate from the AI evidence report, not a second AI model.

## Voluntary exit quote (D45, #32)
Authenticated POST /exit-quote accepts zero-based phaseIndex, phaseCount, reason (voluntary, rejected, review_timeout, delivery_failed, minimum_failed, founder_cancelled), and uncommittedWei (decimal wei string). Returns rateBps, penaltyWei and refundWei. For three phases the voluntary rates are 5%, 3%, 1%; protected exits have 0%. This is an advisory calculation: the platform server must obtain actual agreement status and uncommitted funds from the contract, which is the only authority for settlement. Never pass an investor-supplied reason as an authoritative state. Contract enforcement is pending v1 implementation.
