# Project History

StablePay started as a team project during my internship. In August 2026 I moved it into this repository and have worked on it alone since. **Every commit in this repository is mine** — the team's commit history stays in the internship's private repository.

## What we built as a team

During the internship, a small team of junior developers — including me — built the first working version. We didn't split the work by layer: everyone worked on the smart contracts, the backend and the frontend, and we divided the tasks session by session.

- **Smart contracts** — `EscrowFactory` and `StablePayEscrow`, with milestones, fees and disputes, deployed to Base Sepolia
- **Backend** — Express, Prisma and PostgreSQL, a listener that keeps the database in sync with the blockchain, and email notifications
- **Frontend** — Next.js, wagmi and RainbowKit: create and fund projects, deliver milestones, open disputes, admin pages, timeline and receipt
- **Three security audits**, with most findings fixed

## What I've done solo (since August 2026)

### Took full control of the contracts
- **Only I can now control the platform.** The original admin wallet belonged to a former team member and can't be changed in the contract, so I deployed a new factory with a wallet only I own *(verified on Basescan)*
- **Safer dispute rules.** Reviewed the contracts for security before the redeploy and closed several edge cases in the dispute flow *(109 → 114 contract tests)*
- **No secret keys on the server.** Admin settings are now signed in the browser by the admin's own wallet, so the backend holds no private key

### Tested it like a real user
- **Anyone can set it up from the README.** Cloned the repo into an empty folder and followed only the README. The app worked, but a new developer would have got stuck on a missing setup step — fixed in the READMEs
- **New users know where to start.** A second clean-clone test, this time as a brand-new user, showed that the first steps were confusing. Now the landing page leads straight to registration, the menu appears right after signing up, and a seller with a waiting project is told to register
- **Every feature checked by hand.** About 55 checks in 11 areas with a written checklist, using buyer, seller, admin and unregistered wallets
- **Every bug tracked.** Logged about 155 findings in a register since August and fixed over 120 of them — the rest were looked into and left as deliberate choices or later improvements
- **Emails work, but are off by default.** Tested all 11 notification types with a real inbox. Email stays off unless you add your own mail settings — on a public demo anyone can register any address, so the server could be used to send mail to strangers

### Made sure the money adds up
- **Fees show the right amount.** The app showed 0.97 where the contract paid 0.975 *(fees now use integer math, the same way the contract does)*
- **Both sides see the full picture.** The project card shows what the buyer pays and what the seller receives
- **Receipt matches the blockchain** to the last decimal

### Made it faster and more reliable
- **Startup in seconds instead of 5–6 minutes** *(the backend asks the factory for all escrows instead of scanning old event logs, which also stopped startup from failing on RPC limits)*
- **One wallet popup per action instead of two** *(the backend checks the text against the hash stored on-chain instead of asking for a second signature)*
- **Users stay logged in when the server is busy** *(a rate-limit error no longer looks like "not registered", and the project page pauses updates while the tab is hidden)*

### Cleaned up the code
- **Project page half the size:** 2,344 → 1,126 lines, split into components and a shared `useTx` hook, with no change in behavior
- **Blockchain listener easier to read:** 1,612 → about 1,300 lines, split into five files, with one shared helper for all 13 contract events
- **Fewer hidden traps:** fee values as named constants, no `as any`, chain status read from one shared hook

### Tests, CI and documentation
- **Automated tests:** 114 contract tests and 34 backend tests *(auth, hash check, validation)*
- **Every change to `main` is checked** by GitHub Actions: contract tests and formatting, backend build and tests, frontend build and lint
- **Safe to publish:** checked every commit for leaked secrets before making the repository public
- **No critical security warnings in dependencies.** Ran `npm audit` and fixed every critical warning without breaking upgrades *(Next.js 16.3.5 → 16.5.0, among others)*. The remaining warnings come from wagmi v2's wallet libraries and wait for a planned upgrade to v3
- **Clear docs:** rewrote all four READMEs, documented every environment variable, and added the MIT license

## How I work

I use Claude Code as a pair programmer, and the commits it helped with are marked `Co-Authored-By`. I decide what to build, test every change in the browser with real wallets on Base Sepolia, and make sure I understand the code before it's committed. Most bugs in the register were found in my own testing.
