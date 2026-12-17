# Zakatfolio

Zakat, made clear. A Zakat calculator and tracker that keeps your numbers in your own Google Sheet.

- **For agents and contributors:** read [CLAUDE.md](CLAUDE.md) first (commands, layout, hard rules).
- **Why things are the way they are:** [docs/README.md](docs/README.md) indexes the history, decisions, lessons learnt, fiqh-sourcing rules and open decisions.
- **Related repos:** `zakatfolio-backend` (dataset and engine, private), `zakatfolio-data` (published dataset), `wasiyyah` (will planner, V2).

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run lint
npm run build
```

## Environment variables

| Name | Needed for |
|---|---|
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in (scope: `drive.file`) |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | Session encryption and callback URL |
| `RESEND_API_KEY`, `FROM_EMAIL` | Email reminders and receipts (Resend; the sending domain must be verified there) |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Reminder opt-ins in Turso (libSQL): email + Hijri Zakat date only. Tables are created on first use (`src/lib/reminders/store.ts`). In development without them, an in-memory store is used. |
| `CRON_SECRET` | Lets Vercel Cron call `/api/cron/reminders` (daily, 06:00 UTC, see `vercel.json`). Any long random string. |
| `REMINDERS_SECRET` | Optional. Signs unsubscribe links; falls back to `NEXTAUTH_SECRET`. Set it so rotating the session secret doesn't break old links. |
| `NEXT_PUBLIC_GOOGLE_PICKER_API_KEY` | "Open a sheet shared with me". An API key from the same Google Cloud project, restricted to the **Google Picker API** and to this site's domains. |
| `NEXT_PUBLIC_GOOGLE_APP_ID` | Same feature: the Google Cloud **project number** (not the project ID). |

Reminders: the daily job emails opted-in users 30 days before, 7 days before and on their Zakat date, and records each send so it never repeats. Every email has a one-click unsubscribe link.

Without the two picker settings, the "Open a sheet shared with me" option is hidden; everything else works. Enable the Google Picker API in the project before adding the key.
