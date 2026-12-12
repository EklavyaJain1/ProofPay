# ProofPay
A working hosted and local MVP for controlled agent service purchases, built for Code Relay 5.0.
Light mint/coral UI, GSAP motion, and a Three.js payment scene.

Public prototype: https://proofpay-plum-kappa.vercel.app

Cloud deployment details: docs/deployment.md

## Start
On Windows, double-click **Start-ProofPay.cmd** and keep its console open. It builds and starts the frontend and backend together. Check http://127.0.0.1:5175/api/health if the browser reports an unavailable backend.

Use Node.js 24 or later.
```sh
npm install
npm run dev
```
For the production build:
```sh
npm run build
npm start
```
The production server listens only on http://127.0.0.1:5175.
The dev server prints its own local port. Both include the backend.

## Try the full flow
1. Connect the local wallet.
2. Edit the invoice or upload a synthetic TXT, CSV, or JSON document.
3. Keep “Let Scout choose” to select the cheapest verified provider, or pick one.
4. Set a task budget and request a quote.
5. Inspect verification, limits, price, and expiry. Approve or decline.
6. Review extracted items, verify the receipt signature, and download the result.
7. Visit Transactions for persistent receipts; Spending controls for caps and pause.
8. In Agent directory, inspect/download credentials and test revocation.

## What actually runs
- Node backend with SQLite persistence, separate cookie workspaces and CSRF checks.
- Ed25519 signing and verification with issuer trust, expiry and local revocation.
- did:key identifiers derived from public Ed25519 keys.
- Signed local spending delegations, provider quotes and receipts.
- Real extraction from submitted structured invoice content.
- Automatic provider selection by verified capability and lowest quoted price.
- Server-enforced total allowance, per-payment cap, task cap, expiry and approval.
- Atomic settlement and replay protection. No charge for rejected input.
- Persistent audit events and result hashes.
- Separate Solidity credit contract, compiled and tested in a local Hardhat EVM.

## Honest integration boundaries
The active payment engine is a local SQLite demo-credit ledger. It is not a blockchain.
Spending controls includes a separate local contract demonstration: the backend deploys to an ephemeral EVM, submits an explicitly approved synthetic payment, and verifies the seller event and balance. It is not deployed publicly.
Credits have no monetary value. There is no real wallet or real-money path.
The public Vercel prototype uses private Blob workspace persistence; local mode uses a SQLite file. This is a hackathon prototype with synthetic data and credits.

Credentials are signed custom local envelopes, not Soulverse-issued credentials and not a
claim of W3C VC conformance. Root and provider signing keys remain in the local database.
The browser gets only public keys, claims and signatures.
The local app is the trust authority; this is not a decentralized trust deployment.

Default extraction and provider selection are deterministic, not an LLM.
Optional Ollama integration requires a running model. An Adaption Responses API adapter is also included and requires a backend API key. See docs/integrations.md.
No Soulverse SDK, credentials, biometric check, cloud AI key or public testnet wallet is present.

## Supported invoice formats
CSV:
```csv
description,quantity,unitPrice
Blue pens,3,2.50
Notebook,2,4.00
```
Text:
```text
Invoice: DEMO-042
Notebooks x 4 @ 12.00
Shipping x 1 @ 6.00
Total: 54.00
```
JSON:
```json
{"invoice":"DEMO-042","items":[{"name":"Notebook","quantity":2,"unitPrice":4.00}]}
```
Amounts are USD; quantities are whole numbers. Maximum input is 30 KB / 200 items.
The default parser rejects unsupported formats and inconsistent declared totals.
Use synthetic test documents. Raw invoice text is hashed, not saved in the database;
extracted results are stored with receipts and are removed by workspace reset.

## Optional local AI
Install Ollama and download a model separately. Copy .env.example to .env and set:
```env
AI_MODE=ollama
OLLAMA_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:1.5b
```
Restart the server. Only a loopback Ollama endpoint is allowed in this edition.
Model failure does not silently switch to fake output or charge the user.
Review model-extracted data against the source; a signature proves origin/integrity, not correctness.

## Verification
```sh
npm test
npm run test:browser
npm run test:contract
npm run test:chain-integration
npm run contracts:compile
npm run build
npm audit
```
Browser tests require installed Google Chrome and access to localhost.
They use a separate in-memory database and do not alter your workspace.
The optional model adapter requires a real Ollama instance for live integration validation.

## Local data
.data/proofpay.sqlite stores sessions, local signing keys, provider credentials,
quotes, results, receipts and events. It is excluded from Git and blocked by Vite.
The local cookie identifies a workspace and is HttpOnly / SameSite Strict.
Use the app's reset to clear a workspace. Protect the machine and its local data.

See docs/guide-alignment.md for the hackathon requirements and remaining external integrations.

