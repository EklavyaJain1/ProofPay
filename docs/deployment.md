# Hosted ProofPay prototype
Public URL: https://proofpay-plum-kappa.vercel.app

The Vercel site serves the Vite interface and one Node 24 API function.
Private Vercel Blob stores each cookie workspace snapshot. A request restores an
in-memory SQLite database, executes the existing service, then saves changed state
with an ETag condition. Concurrent conflicting updates return 409 rather than
overwriting an approved payment. Workspace keys, credentials and receipts are private.
The cloud cookie is HttpOnly, Secure and SameSite Strict.

The hosted demonstration uses synthetic credits with no monetary value. It supports
invoice extraction through the structured parser, provider credential verification,
human approval, persistent receipts, spending limits and revocation.
Adaption needs an API key before live model calls. Soulverse is not connected.
The native Hardhat contract lab is available in the source for local execution;
it is intentionally unavailable in the hosted function.

Deployment: vercel deploy --prod
Required infrastructure: linked private Blob store, with its connection credentials
available only in Vercel environment variables. Never commit .env.local.
The prototype does not request real wallet signing or accept real funds.

Presentation: seven reviewed slides; final roster slide removed at the user's request.
Team details retained on cover. Prototype link is on the demo slide.

