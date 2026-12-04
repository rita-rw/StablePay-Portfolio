# StablePay — Backend

Part of the [StablePay](../README.md) monorepo — see the root README for full-stack setup.

Express + TypeScript backend for StablePay. Acts as a database mirror of on-chain escrow state, extended with off-chain metadata (project titles, delivery references, dispute reasons) that cannot be stored on-chain cheaply.

## What it does

- Listens to 14 on-chain events in real time and syncs them to the database
- Exposes a REST API for the frontend (projects, users, milestones, events)
- Authenticates write operations by verifying wallet signatures server-side, and only saves delivery and dispute text if it matches the hash stored on-chain
- Sends optional email notifications on key events (new project, seller accepted, dispute opened, etc.)
- Exposes `/health` and `/ready` endpoints so the listener's status can be monitored — a host such as Railway can use them to detect and restart a broken listener

## Tech Stack

- **Express** + **TypeScript**
- **Prisma** + **PostgreSQL** — database ORM and storage
- **viem** — blockchain reads and event listening
- **Zod** — request validation
- **Nodemailer** — transactional email notifications
- **cors** + **express-rate-limit** — origin allowlist and separate rate limits for reads and writes

## Structure

```
src/
├── abi/           # Contract ABI definitions (read functions and events)
├── controllers/   # Route handlers (projects, users, admin)
├── middleware/    # Zod validation middleware
├── routes/        # Express route definitions
├── services/      # Prisma DB operations (escrow, milestone, user) and on-chain milestone reads
├── utils/         # Sanitization, constants, metadata hash, read-only blockchain client
├── validators/    # Zod request schemas
├── listener/      # Blockchain event listener + DB sync (start, sync, seed, startup, chain)
├── app.ts         # Express app setup — CORS, rate limiting, routes, health checks
├── auth.ts        # Wallet signature verification middleware
├── index.ts       # Entry point — starts the server and the blockchain listener
├── mailer.ts      # Email notifications
└── prisma.ts      # Prisma client instance
test/              # Unit tests (node:test) — auth, hash check, validation
```

## Environment Variables

```bash
DATABASE_URL=
RPC_URL=
RPC_URL_FALLBACK=
FACTORY_ADDRESS=
FACTORY_DEPLOY_BLOCK=
PORT=
PLATFORM_ADDRESS=
ALLOWED_ORIGINS=

# Optional — listener tuning (the defaults work, see .env.example)
CATCH_UP_BATCH_DELAY_MS=
LISTENER_HEARTBEAT_INTERVAL_MS=
LISTENER_STALE_AFTER_MS=
LISTENER_RESTART_BASE_MS=
LISTENER_RESTART_MAX_MS=

# Optional — email notifications (see below)
SMTP_HOST=
SMTP_PORT=
SMTP_SECURE=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
ADMIN_EMAIL=
FRONTEND_URL=
```

## Run locally

Requires Node.js 20.19+, Docker (for PostgreSQL), and a Base Sepolia RPC URL (e.g. from [Alchemy](https://www.alchemy.com/)).

```bash
cd stablepay-back
docker compose up -d        # starts PostgreSQL
cp .env.example .env        # fill in the values — see comments inside the file
npm install
npx prisma generate
npx prisma migrate dev
npm run dev                 # http://localhost:3001
npm test                    # 34 unit tests
```

`PLATFORM_ADDRESS` is the public address of the platform admin wallet — leave it blank to try the app. It only unlocks the `/admin` API routes behind the admin pages. The backend holds no private key: every on-chain action — create, fund, submit, approve, resolve a dispute, change factory settings — is signed in the browser by the connected wallet, and the contracts decide who is allowed.

### Email notifications (optional)

Off by default — if `SMTP_HOST`, `SMTP_USER` or `SMTP_PASS` is missing, no email is sent and everything else works as normal. To turn it on, fill in the `SMTP_*` block in `.env` (commented out in `.env.example`) and restart the backend.

Emails go to the email address each wallet registered with: the seller hears about new, funded, cancelled and approved projects; the buyer hears when the seller accepts, declines or submits work; disputes go to both parties and to `ADMIN_EMAIL`.

With Gmail, use an [App Password](https://myaccount.google.com/apppasswords), not your normal password. Leave email off on a public demo — anyone can register any address, so the server would send mail to strangers.

### Known limitation: events while the backend is offline

The listener saves each on-chain event as it happens. A few details exist only in those
events, not in the contracts' current state: when a project was funded or cancelled, and how
a resolved dispute was split. If the backend is offline when such an event happens, it
catches up on the on-chain state when it restarts, but cannot read the old events back —
free RPC endpoints only allow `eth_getLogs` over 10–200 blocks per call. The funding date
is then set to the time of the catch-up, and the cancellation date and dispute split stay
empty.

Keep the backend running and this never happens. A fresh database against a newly deployed
factory has no history to miss either. A planned fix is to store the last processed block
and read only the missed range in small chunks.
