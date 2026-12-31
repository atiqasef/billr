# Billr

I built this for freelancers who need simple invoices — especially folks in Bangladesh who want Mushak-6.3 VAT on the PDF.

Live: https://billr-woad.vercel.app

Demo login: `demo@billr.app` / `demo123456`  
(The demo user can browse and try the invoice form. Saving, editing, deleting, sending email, status changes and settings are blocked server-side.)

## Stack

- Next.js 16.2.4 (App Router), React 19.2.4
- Neon Postgres (`@neondatabase/serverless` + Drizzle ORM 0.45, neon-http driver)
- Better Auth 1.6 (email/password)
- Resend for invoice emails
- `@react-pdf/renderer` for PDFs
- Zod + React Hook Form
- Tailwind CSS 4

## Run locally

```bash
cp .env.example .env.local
# fill in the values — see below
npm install
npm run dev
```

Then open http://localhost:3000.

Scripts that exist: `npm run build`, `npm start`, `npm run lint`, `npm test`.

`npm test` runs the API routes against an in-memory Postgres (PGlite), so it needs no database and sends no email.

Schema is in `lib/db/schema.ts`. After schema changes you can run `npx drizzle-kit generate`. Apply SQL yourself (Neon SQL editor or similar). There is also `docs/indexes.sql` if you want optional performance indexes — the app does not run that file for you.

## Env vars

Copy from `.env.example`:

| Variable | What it's for |
| --- | --- |
| `DATABASE_URL` | Neon Postgres URL |
| `NEXT_PUBLIC_APP_URL` | Public site URL (auth client + invoice links) |
| `BETTER_AUTH_SECRET` | Better Auth server secret (required). Generate with `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | Better Auth base URL for callbacks (usually same as `NEXT_PUBLIC_APP_URL`) |
| `RESEND_API_KEY` | Resend API key |
| `RESEND_FROM_EMAIL` | From address for invoice emails |
| `OPENAI_API_KEY` | Optional. Unused at runtime; an unwired OpenAI helper exists in `lib/ai` |
| `SEED_SECRET` | Protects `POST /api/seed-demo` (`x-seed-secret` header) |

To seed the demo user into an empty DB: `POST /api/seed-demo` with that secret header (idempotent if the user already exists), or use `scripts/seed.ts` / `scripts/create-demo-prod.ts` when you have a DB connection.

The demo's sample invoices are dated relative to today. When the demo user opens the dashboard and no payment falls in the current month, `lib/demo-data.ts` replaces that user's records with a fresh set.

## Known limitations

- **Text fill is a demo.** The “describe your invoice” box uses a small rule-based parser (`mockParseInvoice`). It is not a live AI model and needs no API key.
- **Free plan:** 5 invoices per calendar month. Pro ($3/mo) is unlimited; upgrade is manual (Payoneer + email) — there is no Stripe or automated billing. Someone flips `users.plan` in the DB.
- **Payment methods are display-only.** Payoneer, Wise, and bKash details from settings are printed on the invoice/PDF. The app does not collect or process payments.
- **Email** goes through Resend when you hit send. Configure `RESEND_*` or it will fail.
