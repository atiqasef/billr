# Billr

Billr is a small invoice app for freelancers. You can create invoices by hand or from a short text prompt (demo rule-based parser, not a live AI model), add Bangladesh Mushak-6.3 VAT when needed, download a PDF, and email the client a shareable link.

## Stack

Versions from `package.json`:

- Next.js 16.2.4 (App Router) and React 19.2.4
- Neon Postgres via `@neondatabase/serverless` and Drizzle ORM 0.45
- Better Auth 1.6 for email/password sessions
- Resend for email
- `@react-pdf/renderer` for PDFs
- Zod + React Hook Form for validation
- Tailwind CSS 4 + shadcn-style UI components

## Local setup

1. Copy env vars:

```bash
cp .env.example .env.local
```

2. Fill in `.env.local` (see below).

3. Install and run:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts: `npm run build`, `npm start`, `npm run lint`.

## Environment variables

These are read from the app/scripts (also listed in `.env.example`):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon Postgres URL |
| `NEXT_PUBLIC_APP_URL` | Public site URL (auth client + invoice links) |
| `RESEND_API_KEY` | Resend API key |
| `RESEND_FROM_EMAIL` | From address for invoice emails |
| `OPENAI_API_KEY` | Optional. Present for a future real parser; live app uses the mock demo parser |
| `SEED_SECRET` | Shared secret for `POST /api/seed-demo` (`x-seed-secret` header) |

Better Auth also expects a server secret such as `BETTER_AUTH_SECRET` in the environment (library default; not referenced directly in app code).

## Database and migrations

Schema lives in `lib/db/schema.ts`. Drizzle Kit config is `drizzle.config.ts`. SQL migrations are under `drizzle/`.

Generate migrations after schema changes:

```bash
npx drizzle-kit generate
```

Apply them with your usual Postgres workflow (for example Neon SQL Editor or `drizzle-kit migrate`). Prefer additive changes only in production.

## AI parsing (demo mode)

Invoice text fill uses `mockParseInvoice` in `lib/ai/parse-invoice.ts` via `POST /api/ai/parse-invoice`. It is a small rule-based demo (amounts, due dates, a few keywords), not a live model, and needs no API key. An unwired OpenAI helper (`parseInvoicePrompt`) sits in the same file for later; to plug in a real model, call that helper from the route instead of the mock and set `OPENAI_API_KEY`.

## Demo account

There is a seeded demo user:

- Email: `demo@billr.app`
- Password: `demo123456`

The login page has a "Try demo account" button. Demo settings are read-only on the server (`DEMO_READ_ONLY`).

To seed the demo user in an empty database, call `POST /api/seed-demo` with header `x-seed-secret: <SEED_SECRET>`. The route is idempotent if the demo user already exists. Prefer the scripts in `scripts/` for local/prod seeding when you have a direct DB connection.

## Main routes

- `/` — landing
- `/login` — sign in / sign up
- `/dashboard` — invoice list
- `/invoice/new` — create invoice
- `/invoice/[id]` — owner detail
- `/invoice/[id]/view` — public client view
- `/settings` — profile and payment methods
- `/upgrade` — Pro upgrade instructions
