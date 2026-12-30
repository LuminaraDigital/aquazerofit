# Monitoring and recovery runbook

Production monitoring for AquaZeroFit, set up on 30 December 2026 (Sydney time).
Scope: Google Cloud project `aquazerofit` (Cloud Run `aquazerofit-api` in
`australia-southeast1`, Cloud SQL Postgres `azf-pg`) and the Cloudflare Worker
that serves `aquazerofit.com` and proxies the API.

Why this exists: on 5 December 2026 the production API was down for about
12 hours because Google Cloud billing was disabled, and nobody noticed. The
checks below are meant to make that impossible to miss.

## Who gets alerts

Every alert policy below sends email to `luminaradigitalagency@gmail.com`
through the notification channel "AquaZeroFit ops email"
(`projects/aquazerofit/notificationChannels/9987420716097134978`).
Tunji owns the response. Budget alerts go to the same channel.

## Uptime checks

Both checks run every 1 minute from all six Google checker regions
(Asia Pacific, Europe, South America, and three in the USA), over HTTPS with
certificate validation, and pass only on HTTP 200 plus a content match.

| Check | Target | Must contain | ID |
| --- | --- | --- | --- |
| AZF - aquazerofit.com landing page | `https://aquazerofit.com/` | `<title>AquaZeroFit` | `azf-aquazerofit-com-landing-page-1pxjq4GL53I` |
| AZF - API readiness via aquazerofit.com/ready | `https://aquazerofit.com/ready` | `"status":"ready"` | `azf-api-readiness-via-aquazerofit-com-ready-RgCY8RxQ_IA` |

`/ready` is public and unauthenticated. It checks that the API can reach the
database, so it fails when Cloud SQL is down, including when billing is
disabled. `/health` only proves the process is up. `/api/v1/health` needs
authentication and is not used.

## Alert policies

| Policy | Fires when | ID |
| --- | --- | --- |
| AZF - Uptime: aquazerofit.com landing page failing from 2+ regions for 5 min | 2 or more checker regions fail the landing page check for 5 minutes | `11173989373081580599` |
| AZF - Uptime: API readiness aquazerofit.com/ready failing from 2+ regions for 5 min | 2 or more checker regions fail the `/ready` check for 5 minutes | `252274804863988348` |
| AZF - Cloud Run aquazerofit-api 5xx ratio above 5% for 10 min | More than 5% of requests return 5xx, for 10 minutes | `11800521368182758881` |
| AZF - Cloud Run aquazerofit-api p95 latency above 5s for 10 min | p95 request latency above 5000 ms, for 10 minutes | `11800521368182756734` |

These earlier policies also email the same channel and stay in place:

- AZF - Cloud Run aquazerofit-api 5xx responses (more than 10 in 5 minutes)
- AZF - Cloud Run aquazerofit-api crash or failed revision
- AZF - Cloud SQL azf-pg CPU above 80%
- AZF - Cloud SQL azf-pg disk above 80%
- AZF - Stripe webhook HTTP errors
- AZF - Vision degraded to mock

## Billing

- Billing account: "Firebase Payment" (`01B21F-243E8D-F246E9`), currency AUD.
  It also pays for project `luminaradigital-680fc`.
- Budget: "AquaZeroFit monthly (A$100)"
  (`billingAccounts/01B21F-243E8D-F246E9/budgets/d3e72cee-eb4e-4290-a89a-cc7cc27619de`),
  scoped to project `aquazerofit`, alerts at 50%, 90% and 100% of actual spend
  and at 100% of forecast spend.
- A budget alert does not stop spending, and it does not warn about a failed
  card. A declined card is what closed this account before (November and
  December 2026). Google emails "past due", "suspended" and "terminated"
  notices to the billing admins. Treat any of those as an outage risk and fix
  the payment method the same day.
- Check status: `gcloud billing projects describe aquazerofit` should show
  `billingEnabled: true`, and `gcloud billing accounts describe 01B21F-243E8D-F246E9`
  should show `open: true`.

## When an alert arrives

1. Open `https://aquazerofit.com/ready` and `https://aquazerofit.com/`.
2. Check billing first: `gcloud billing projects describe aquazerofit`. If
   billing is disabled, reopen the billing account or fix the payment method in
   the Cloud Console billing page. Nothing else will bring the API back.
3. Check Cloud Run: `gcloud run services describe aquazerofit-api --region=australia-southeast1 --project=aquazerofit`.
   Look at recent revisions and logs for crashes.
4. Check Cloud SQL: `gcloud sql instances describe azf-pg --project=aquazerofit`
   should show `RUNNABLE`.
5. If only the landing page fails, check the Cloudflare Worker and DNS.
6. If a bad deploy caused it, roll Cloud Run back to the previous revision or
   the Worker to its previous version, following `docs/OPERATIONS.md`.

## Backups

Cloud SQL `azf-pg` settings, confirmed 30 December 2026:

- Automated daily backups: on, window starts 15:00 UTC (2:00 AM Sydney in
  daylight saving time).
- Backups retained: 7.
- Point-in-time recovery: on, transaction logs kept for 7 days.
- Backups are stored in the `asia` multi-region.

No automated backups ran between 11 and 25 December 2026, while the billing
account was closed. They resumed on 26 December 2026.

## Restore test, 30 December 2026

- Created temporary instance `azf-pg-restore-test-20261230` (same tier,
  `db-f1-micro`): 6 min 50 s.
- Restored backup `1798556400000` (window 29 December 2026 15:00 UTC) into it:
  12 min 14 s. The instance was `RUNNABLE`.
- Checked contents with counts only: 1,217 documents in `public.documents`,
  across containers audit 343, ledger 223, content 218, logs 158, users 150,
  ai 84, plans 19, profiles 19, foodsOff 3. Newest row 29 December 2026
  02:23 UTC.
- Deleted the temporary instance and confirmed it no longer exists (404).
- Recovery time from starting the temporary instance to a verified restore:
  about 19 minutes, plus the time to switch the app over if that is needed.

## Restore procedure

Never restore a backup over `azf-pg` directly unless Tunji has decided to
lose every write made after that backup. Restore into a new instance, check
it, then switch over.

1. Pick the backup:
   ```bash
   gcloud sql backups list --instance=azf-pg --project=aquazerofit
   ```
2. Create a temporary instance with the same version and tier:
   ```bash
   gcloud sql instances create azf-pg-restore-TEMP \
     --project=aquazerofit --database-version=POSTGRES_16 \
     --tier=db-f1-micro --region=australia-southeast1 --edition=enterprise \
     --storage-size=10 --storage-type=SSD --no-backup --no-deletion-protection
   ```
3. Restore the chosen backup into the temporary instance:
   ```bash
   gcloud sql backups restore BACKUP_ID \
     --restore-instance=azf-pg-restore-TEMP --backup-instance=azf-pg \
     --project=aquazerofit
   ```
   For point-in-time recovery instead, clone `azf-pg` with
   `--point-in-time=YYYY-MM-DDTHH:MM:SSZ`.
4. Check it. Connect with the Cloud SQL Auth Proxy and run counts only. Do not
   print user data.
   ```bash
   cloud-sql-proxy --port 5433 aquazerofit:australia-southeast1:azf-pg-restore-TEMP
   psql -h 127.0.0.1 -p 5433 -U azf -d aquazerofit \
     -c "select container, count(*) from documents group by container order by 2 desc;"
   ```
5. To switch over, point the API at the restored instance (update the
   `DATABASE_URL` secret and the Cloud Run Cloud SQL connection) only with
   Tunji's yes, because that is a production change.
6. Delete the temporary instance when finished, and confirm it is gone:
   ```bash
   gcloud sql instances delete azf-pg-restore-TEMP --project=aquazerofit
   gcloud sql instances list --project=aquazerofit
   ```

A temporary `db-f1-micro` instance costs a few cents per hour and only while
it exists.
