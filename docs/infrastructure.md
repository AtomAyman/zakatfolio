# Infrastructure and release process

How Zakatfolio is built, deployed and watched. Plan and costs:
[Zakatfolio production infrastructure plan](https://claude.ai/artifact/E55DjE1PXWS5UoRPM14LHq).

## Environments

Five environments share code and nothing else. No database, secret, OAuth
client or email key is used in more than one.

| Environment | Code from | Address | Turso database | Access | Email |
| --- | --- | --- | --- | --- | --- |
| Production | `main` | zakatfolio.com | `zakatfolio-prod` | Public | Everyone |
| Staging (QA) | `staging` | staging.zakatfolio.com | `zakatfolio-staging` | Vercel login | `EMAIL_ALLOWLIST` only |
| Dev | `dev` | dev.zakatfolio.com | `zakatfolio-dev` | Vercel login | `EMAIL_ALLOWLIST` only |
| Preview | Pull requests | `*.vercel.app` | `zakatfolio-dev` | Vercel login | `EMAIL_ALLOWLIST` only |
| Local | Your machine | localhost:3000 | `zakatfolio-dev` or none | You | `EMAIL_ALLOWLIST` only |

The code knows where it runs through `appEnv()` (`src/lib/infra/app-env.ts`):
Vercel's `VERCEL_ENV` plus the branch name, or `APP_ENV` on other hosts.

## Release flow

Changes move `feature branch` → `dev` → `staging` → `main`. Each step is a pull request.

1. Branch from `dev`, open a pull request into `dev`. Vercel builds a private preview.
2. The **CI / checks** job must pass: lint, type check, unit tests, production build, `npm audit` (high and above).
   On pull requests, dependency review also blocks new high-severity packages.
3. Merge. dev.zakatfolio.com redeploys with the dev database. Use it for day-to-day checks; it can break.
4. When dev is ready for QA, open a pull request `dev` → `staging` titled `QA YYYY-MM-DD`. Merge.
   staging.zakatfolio.com redeploys. Click through sign-in, a calculation, saving to the Sheet, and reminder settings.
5. Open a pull request `staging` → `main` titled `Release YYYY-MM-DD`. Merge to deploy production.
6. Check `https://zakatfolio.com/api/health` shows the new `commit`.

Merge these promotion pull requests with a **merge commit**, not squash, so the
three branches keep the same history and the next promotion has no conflicts.

**Rollback:** Vercel → Deployments → previous production deployment → Instant Rollback.
Then fix forward through steps 1 to 5.

**Hotfix:** branch from `main`, pull request into `main`, then merge `main` back into `staging` and `dev`.

### Branch rules (GitHub → Settings → Rules → Rulesets)

One ruleset, "Environment branches", on `main`, `staging` and `dev`:
block deletion, block force pushes, require a pull request, and require the
**CI / checks** status. On `main` and `staging`, also allow only merge commits.

### Database changes

Tables are created by the code that uses them (`CREATE TABLE IF NOT EXISTS`).
Changes must be additive (new tables or nullable columns) until the code that
stops using the old shape is live everywhere, so a rollback never meets a
schema it can't read. Staging gets every change first.

## Guard rails in the code

| What | Where |
| --- | --- |
| Build fails on production or staging if a required secret is missing or weak | `scripts/check-env.mjs` (runs in `prebuild`) |
| Security headers, CSP (report-only until `CSP_ENFORCE=true`), noindex off production | `src/lib/infra/security-headers.ts`, `next.config.ts` |
| Rate limits on email and reminder routes, shared through Turso | `src/lib/infra/rate-limit.ts` |
| No email to real users outside production | `canEmail` in `src/lib/reminders/email.ts` |
| Error reports with personal data stripped | `src/lib/infra/sentry-options.ts`, `src/instrumentation*.ts` |
| Health check for uptime monitors | `GET /api/health` |
| Prices cached at the CDN for 5 minutes | `src/app/api/prices/route.ts` |

### Switching CSP to enforce

Run a week on staging with Sentry connected. If Sentry shows no CSP reports
from real pages, set `CSP_ENFORCE=true` on staging, test, then on production.
A new third-party script must be added to `contentSecurityPolicy()` first.

## Environment variables

Set in Vercel → Settings → Environment Variables. Mark every secret **Sensitive**.
"Preview (staging)" means a Preview variable scoped to the `staging` branch, and
"Preview (dev)" one scoped to the `dev` branch.

| Variable | Production | Preview (staging) | Preview (dev) | Preview (other) | Notes |
| --- | --- | --- | --- | --- | --- |
| `NEXTAUTH_SECRET` | own | own | own | own | `openssl rand -base64 32`, 32+ chars |
| `NEXTAUTH_URL` | https://zakatfolio.com | https://staging.zakatfolio.com | https://dev.zakatfolio.com | unset (uses the preview URL) | |
| `GOOGLE_CLIENT_ID` / `_SECRET` | prod client | non-prod client | non-prod client | non-prod client | |
| `TURSO_DATABASE_URL` / `_AUTH_TOKEN` | prod DB | staging DB | dev DB | dev DB | |
| `RESEND_API_KEY` | prod key | staging key | dev key | dev key | sending-only keys |
| `EMAIL_ALLOWLIST` | unset | your addresses | your addresses | your addresses | |
| `REMINDERS_SECRET`, `CRON_SECRET` | own | own | own | own | |
| `NEXT_PUBLIC_SENTRY_DSN` | same DSN | same DSN | same DSN | same DSN | environment tag separates them |
| `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | set | unset | unset | unset | source maps upload |
| `CSP_ENFORCE` | `false` then `true` | `false` then `true` | `false` | `false` | |

## Monitoring

- **Errors:** Sentry, project `zakatfolio`, filtered by environment. Alerts by email.
- **Uptime:** Better Stack checks `/api/health` on production and staging; status page at status.zakatfolio.com.
- **Traffic:** no analytics for now. Choosing between none and a cookieless page-view counter is an open decision (docs/open-decisions.md); the cookie policy says there is none.
- **Logs:** Vercel runtime logs (1 hour on Hobby).

## Moving to Cloudflare Workers

Nothing here is Vercel-only. On Workers: set `APP_ENV` per environment, move
the headers from `next.config.ts` unchanged, replace the Vercel cron with a
Cron Trigger, and move the firewall rules to Cloudflare WAF.
