# Running and connecting ProofPay

## Backend unavailable
The frontend and API must be served by the same process. A localhost link alone does
not keep a server alive after a machine restart or when a background process ends.

Double-click Start-ProofPay.cmd. It installs missing dependencies, rebuilds, and starts
the complete app in a console. Keep that console running while using the app.
Or run npm ci, npm run build, then npm start with Node 24+.
Health endpoint: http://127.0.0.1:5175/api/health
API endpoint: http://127.0.0.1:5175/api/state

Opening dist/index.html directly or using an unrelated static server will not provide the API.
The app binds to loopback. It has not been deployed to an internet host.

## Adaption Labs
Official Responses API docs:
https://docs.adaptionlabs.ai/inference-stacks/generate-a-model-response/
https://docs.adaptionlabs.ai/api/resources/responses/methods/create
Server endpoint: https://api.prod.adaptionlabs.ai/api/v1/responses

The supplied Code Relay referral page showed +250 credits when inspected.
The user's quoted form said $1,250. The total benefit is unverified; none was claimed.
Account creation and an API key are still required. Do not commit the key.
To activate, copy .env.example to .env and set AI_MODE=adaption,
ADAPTION_API_KEY to your key, and ADAPTION_MODEL to a model available to that key.
The default model identifier is qwen3.5-397b, as shown in official API examples.
Restart the app. Only test invoices should be submitted.
Invoice content is sent to Adaption when this mode is active. Requests use store:false and tools:[].
Automated tests validate request/response handling with a test transport.
No live Adaption call is claimed without actual credentials.

## Local chain demonstration
Spending controls -> Approve local chain demo calls the backend, deploys ProofPayCredits
to an ephemeral Hardhat EVM (31337), mints synthetic credits, sets limits and provider
permissions, sends an explicitly approved credit transfer, then verifies the Paid event
and seller balance. It returns a real local transaction hash and contract address.
The chain is discarded after each run. The main workspace ledger remains SQLite.
This is not a public testnet deployment and the demo credits have no monetary value.

## Soulverse
The guide supplies conceptual capabilities and states sandbox/SDK access is shared
separately. No usable SDK credentials or endpoint contract were supplied.
This app does not invent those endpoints or claim Soulverse verification.
Local Ed25519 credentials exercise identity, authority, verification and revocation.
Replace the local issuer/verifier with the supported SoulID/CMS sandbox client when
organizer access is provided. SoulScan would additionally require explicit scan consent.

