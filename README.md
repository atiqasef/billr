# Billr

An invoicing app for Bangladeshi freelancers who bill clients abroad. Make an invoice, send the client a link or a PDF, and see who still owes you.

**[Open the app](https://billr-woad.vercel.app)** and click "Try demo account" on the sign-in page. The demo is read-only, so you can look at everything but not change it.

![Billr dashboard](docs/screenshots/dashboard.png)

## What it does

- Invoices in USD, EUR, GBP and BDT
- Optional 15% VAT with a Mushak-6.3 section on the invoice and the PDF
- A public page for each invoice, so the client doesn't need an account
- Your Payoneer, Wise and bKash details on every unpaid invoice
- Totals for what is unpaid, overdue and paid this month, kept separate per currency
- Sending invoices by email

| New invoice | What the client sees |
| --- | --- |
| ![New invoice form](docs/screenshots/new-invoice.png) | ![Client view of an invoice](docs/screenshots/client-view.png) |

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Neon Postgres with Drizzle, Better Auth, Resend, and React PDF.

## Running it

You need Node 20.9 or newer and a Postgres database on [Neon](https://neon.tech).

```bash
git clone https://github.com/atiqasef/billr.git
cd billr
npm install
cp .env.example .env.local
```

Fill in `.env.local`, then create the tables and start it:

```bash
npx drizzle-kit push
npm run dev
```

| Variable | Notes |
| --- | --- |
| `DATABASE_URL` | Neon connection string |
| `NEXT_PUBLIC_APP_URL` | Used in the links sent to clients |
| `BETTER_AUTH_URL` | Same value as above in most cases |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
| `RESEND_API_KEY` | Any value works if you don't send email |
| `RESEND_FROM_EMAIL` | Must be on a domain you verified in Resend |
| `SEED_SECRET` | Needed only to create the demo user |

To add the demo user:

```bash
curl -X POST http://localhost:3000/api/seed-demo -H "x-seed-secret: YOUR_SEED_SECRET"
```

The demo invoices are dated around today and get replaced once a month, otherwise they would all end up overdue.

## Tests

```bash
npm test
```

These run the invoice routes against an in-memory Postgres. No database or email account needed.

## How a few things work

**Invoice numbers.** The next number is the highest one so far plus one, not a count, so deleting an invoice never gives two invoices the same number. Saving takes a lock per user first, so two saves at the same moment can't collide either.

**Totals.** The server works out every amount again from quantity and rate. Whatever total the browser sends is ignored.

**Drafts.** A client can't open a draft, even with the link. It has to be sent or marked as sent first.

## Not done yet

- The app doesn't take payments. It only shows the client how to pay.
- Upgrading to Pro is manual. There is no card checkout.
- The "describe your invoice" box matches simple text patterns. It is not AI.
- There is no password reset.
