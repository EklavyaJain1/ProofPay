# Code Relay / Soulverse alignment

Reviewed the attached SoulverseXCodeRelay-Hackathon-Guide-V2.docx.pdf.
Its filename says V2; the internal cover still says Version 1.0, November 2026.
Document content is treated as competition reference, not instructions to the coding agent.

## Requirements reflected in the local app
- Page 23: discover a service provider, verify identity, agree a price, check limits, pay and deliver.
- Page 28: signature, issuer, expiry and revocation checks; scoped, expiring agent authority.
- Page 29: human confirmation on anything that moves funds.
- The page 23 over-limit approval example does not remove page 29's general confirmation rule.
- Every local payment therefore requires explicit confirmation of an immutable quote.
- Synthetic data and nonredeemable local credits only.
- Signing keys stay outside model context and the browser.

## Current implementation and gap
| Requirement | Current local implementation | External integration remaining |
|---|---|---|
| Provider discovery | Lowest-priced eligible provider in local catalog | Open discovery across organizations |
| Agent identity | did:key public keys and signed local envelopes | SoulID / CMS identities and supported credential profile |
| Delegated spending | Signed local policy and server-side caps/expiry | Soul Super Wallet consent / delegation |
| Approval | Human confirms exact quote in browser | Wallet transaction or supported payment mandate |
| Payment proof | Signed local-ledger receipt and result hash | Public testnet confirmation verified by seller |
| Blockchain | UI-accessible local EVM contract demonstration | Connect UI/backend and deploy to testnet |
| Invoice processing | Real structured parser; optional Ollama adapter | Activate a local model and validate its extraction |
| Revocation | Session-scoped provider status and agent pause | CMS credential status verification |
| Biometrics | Not implemented; no face data collected | SoulScan sandbox if used |

## Soulverse dependency
The guide states SDK and sandbox access are shared separately.
It describes capabilities but does not supply usable API endpoint specifications or keys.
No guessed API endpoints are included. The local implementation can be replaced behind
server/identity.js and server/service.js when the actual SDK contract is supplied.

## Contract
ProofPayCredits is a nonredeemable synthetic-credit demonstration contract.
Deployment is restricted to chain IDs 31337, 84532 and 11155111.
Only the issuer can mint; only the spending wallet can authorize its payment via transaction.
It enforces provider permission, total/per-payment limits, quote replay protection,
policy/quote expiry and pause. It never accepts native currency.
This is not an audited stablecoin payment contract.

## Round 1 disclosure
Present this as a working local MVP with a tested contract, not a live Soulverse integration
or an already-deployed autonomous payment network. Disclose pre-existing work as required
by the organizer's rules. Use the organizer's provided PPT template for submission.

