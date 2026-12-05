# StablePay

[![CI](https://github.com/rita-rw/StablePay-Portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/rita-rw/StablePay-Portfolio/actions/workflows/ci.yml)

A milestone-based escrow platform built on Base, a Layer-2 Ethereum blockchain. Clients and freelancers agree on project milestones upfront — funds are locked in a smart contract and released only when each milestone is approved. Disputes are resolved by the platform, with built-in timeouts and protection mechanisms for both parties.

Started as a team internship project and developed solo since then — see [`PROJECT_HISTORY.md`](PROJECT_HISTORY.md) for what the team built and what I've done since.

---

## What it does

- **Buyers** create an escrow contract, define milestones with USDC amounts, and fund the contract
- **Sellers** accept the project, submit proof of delivery per milestone, and receive payment on approval
- **Disputes** escalate to a platform admin who can split the milestone payment between both parties
- All on-chain activity is synced to a backend database and surfaced in a real-time UI — every transaction is publicly verifiable on-chain (see contract addresses below)

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Smart contracts | Solidity 0.8.28, Foundry, OpenZeppelin |
| Blockchain | Base (L2 Ethereum), USDC (ERC-20) |
| Backend | Node.js, Express, TypeScript, Prisma, PostgreSQL, viem |
| Frontend | Next.js 16, React 19, TypeScript, wagmi, viem, RainbowKit, Tailwind CSS v4 |
| Auth | Stateless wallet signature verification (no sessions or passwords) |

---

## Architecture

```
stablepay-smart/    Solidity smart contracts (EscrowFactory + StablePayEscrow)
stablepay-back/     Express + PostgreSQL backend — blockchain listener + REST API
stablepay-front/    Next.js frontend — wallet-based login UI, with separate views for buyers, sellers, and admins
```

The smart contracts are the source of truth. The backend listens to 14 on-chain events and mirrors state to a database, adding off-chain metadata (titles, delivery references, dispute reasons). The frontend reads directly from both the chain and the backend.

---

## Key Features

- **Seller acceptance** — the seller must accept a project before the buyer can fund it, so money is never locked with a seller who never answers
- **Milestone escrow** — funds locked per milestone, released only on approval
- **Auto-approval** — seller can claim payment if the buyer does not act (14 days by default)
- **Dispute resolution** — platform can split a milestone between buyer and seller
- **Correction window** — buyer-opened disputes give the seller a window to resubmit before escalation (7 days by default)
- **Dispute timeout** — if a dispute is never resolved, either party can trigger a full buyer refund (30 days by default)
- **Email notifications (optional)** — sent on key events (new project, seller accepted, dispute opened, milestone approved, etc.) when SMTP is configured
- **Role-based UI** — separate views for buyers, sellers, and platform admins

---

## Smart Contract: Escrow Lifecycle

```
createEscrow()  →  [seller accepts / rejects]
                        ↓ accepted
                   fund()  →  submitMilestone()  →  approveMilestone()  →  PAID
                                                  →  openDispute()
                                                         ↓
                                                   resolveDispute()  →  RESOLVED / PAID / REFUNDED
```

---

## Deployed (Base Sepolia Testnet)

| | Address |
|---|---|
| EscrowFactory | [`0x51f0011be8abcc57b9948c03c84f28068564a77d`](https://sepolia.basescan.org/address/0x51f0011be8abcc57b9948c03c84f28068564a77d) |
| USDC | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Block explorer | [sepolia.basescan.org](https://sepolia.basescan.org) |

---

## Run Locally

Requires Node.js 20.19+, Docker (for PostgreSQL), and a Base Sepolia RPC URL (e.g. from [Alchemy](https://www.alchemy.com/)).

```bash
git clone https://github.com/rita-rw/StablePay-Portfolio.git
cd StablePay-Portfolio
```

**1. Backend**
```bash
cd stablepay-back
docker compose up -d        # starts PostgreSQL
cp .env.example .env        # fill in the values — see comments inside the file
npm install
npx prisma generate
npx prisma migrate dev
npm run dev                 # http://localhost:3001
```

`PLATFORM_ADDRESS` is the public address of the platform admin wallet — leave it blank to try the app. It only unlocks the admin pages (Dispute Management and Admin Settings). The backend holds no private key: every on-chain action — create, fund, submit, approve, resolve a dispute, change factory settings — is signed in the browser by the connected wallet, and the contracts decide who is allowed.

**2. Frontend**
```bash
cd stablepay-front
cp .env.example .env        # fill in the values — see comments inside the file
npm install
npm run dev                 # http://localhost:3000
```

The smart contracts are already deployed to Base Sepolia (addresses above) — the backend and frontend point at them directly, no deployment needed to run the app locally. To work on the contracts themselves (`forge test`, `forge build`), clone with `git clone --recurse-submodules` (the contract libraries are git submodules) and see [`stablepay-smart/README.md`](stablepay-smart/README.md).

Full environment variable lists and per-service details: [`stablepay-back/README.md`](stablepay-back/README.md) · [`stablepay-front/README.md`](stablepay-front/README.md) · [`stablepay-smart/README.md`](stablepay-smart/README.md)

---

## Trying the Escrow Flow

You need two wallets (e.g. two MetaMask accounts) — one buyer, one seller.

1. **Gas:** every transaction costs a little test ETH. Get free Base Sepolia ETH for both wallets from a faucet (e.g. [Alchemy's Base Sepolia faucet](https://www.alchemy.com/faucets/base-sepolia)).
2. **Test USDC:** get free USDC on Base Sepolia for the buyer wallet from [faucet.circle.com](https://faucet.circle.com).
3. **Show the token in MetaMask:** Import tokens → `0x036CbD53842c5426634e7929541eC2318f3dCF7e`.

**The flow**
1. Register both wallets in the app
2. **Buyer** creates a project with milestones and the seller's wallet address
3. **Seller** accepts the project
4. **Buyer** funds it — the USDC is now locked in the escrow contract
5. **Seller** submits a milestone
6. **Buyer** approves it (the seller is paid) or opens a dispute

**Good to know**
- On the first start with an empty database, the backend reads all existing escrows from the chain in the background. This takes about a minute; the app works meanwhile.
- Turn off MetaMask *Smart Transactions* while testing. Its relay can report a failure even when the transaction went through.
- You can run the full flow up to an escalated dispute. **Resolving** a dispute needs the platform admin wallet, which is fixed in the deployed contract.
- `npm install` shows some dependency warnings from WalletConnect/MetaMask packages pulled in by wagmi v2. They don't affect the contracts or the app.

---

## Known Limitations

- **Testnet only, run locally.** StablePay runs on Base Sepolia with test USDC and isn't deployed live. A visitor would need two wallets, test ETH and test USDC to try it, so I demo it locally instead.
- **One admin wallet.** The platform wallet that resolves disputes is a single key, not a multisig. That's fine for a demo, but real money would need a multisig such as Safe.
- **Wallet required, USDC only.** Users sign in with a crypto wallet. The contract accepts any ERC-20 token, but the app is built for USDC.
- **MetaMask Smart Transactions can report a false failure.** Accept, reject and milestones re-check the chain and correct themselves. Creating, funding and cancelling a project don't yet.
- **The timeline can lose a dispute.** If the seller resubmits during a dispute, the contract clears the dispute and the timeline no longer shows it. Payments are not affected.
- **Events while the backend is offline.** A few details only exist in events (e.g. when a project was funded, how a dispute was split). If the backend misses them, they are shown as approximate — see [`stablepay-back/README.md`](stablepay-back/README.md).
- **Project titles live in the backend database.** The chain stores only a hash of them. If you run the app against the deployed factory with a fresh database, escrows created by others show up as "Untitled Project", dated when your backend first synced them.
- **Dispute and delivery text is stored off-chain.** Only a hash is stored on-chain, and the backend refuses text that doesn't match it. It's cheaper and searchable, but a database is less permanent than the blockchain.

## Future Improvements

- **Safer dispute resolution:** a multisig admin wallet, plus a 48-hour delay and an appeal step before a decision is final
- **Easier sign-in:** email or Google login (Web3Auth), and a login session instead of short-lived signatures
- **Dispute chat** between buyer and seller
- **File attachments for deliveries:** stored on IPFS, with the file's hash on-chain so the buyer can verify it
- **More automated tests:** API tests and end-to-end tests of the whole flow (Playwright)
- **Fix the two issues above:** re-check the chain after every transaction, and build the timeline from the event log
- **Upgrade wagmi v2 → v3** to clear the dependency warnings
- **Code cleanup:** split the dispute page into components, share one save function in the backend, type the ABIs with `as const`, and move the remaining inline styles into CSS classes

---

## License

[MIT](LICENSE)

---

## Contact

Rita Wildrot
[rita.wildrot@gmail.com](mailto:rita.wildrot@gmail.com) · [LinkedIn](https://www.linkedin.com/in/rita-wildrot-8137a7133/) · [GitHub](https://github.com/rita-rw)
