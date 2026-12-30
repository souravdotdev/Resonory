# Deploying the waitlist page

`apps/waitlist` is the waitlist page at `resonory.com`: the page and its `POST /api/waitlist` endpoint, deployed together as one Vercel project on the free tier. It is independent of `apps/web`, `apps/api` and `apps/worker`; it only uses `@resonory/db`'s schema and the shared config packages. It also emails each new signup a Welcome email through Resend. This is the checklist for setting it up on Vercel by hand.

![Waitlist signup](./diagrams/waitlist-signup.excalidraw.svg)

## Before you start

- A Supabase project, with its connection strings to hand (Project Settings → Database → Connection string). You need two of them:
  - the **transaction pooler** URI, port `6543`, for the app;
  - the **session pooler** URI (port `5432` on the pooler host) or the **direct connection** URI (port `5432`), for running migrations.
- The `resonory.com` domain, with its DNS on Cloudflare (Email Routing needs it there), and access to those settings.
- A [Resend](https://resend.com) account, for the Welcome email.

Never run these steps with the main checkout's `.env` files unless you mean to: they point at production.

## Checklist

### 1. Import the repo with `apps/waitlist` as the Root Directory

In Vercel, **Add New → Project**, import `souravdotdev/Resonory`, and set **Root Directory** to `apps/waitlist`. Vercel detects Next.js and the pnpm workspace:

- Leave **Include files outside the root directory in the Build Step** on (Vercel turns it on by default for monorepos). The app imports `@resonory/db` and the shared configs from outside its folder.
- Leave the install and build commands at their defaults. Vercel runs `pnpm install` from the monorepo root (it finds `pnpm-lock.yaml` and `pnpm-workspace.yaml` there) and then `next build` in `apps/waitlist`.

The build needs no database: the connection opens on first use, so `next build` passes with `DATABASE_URL` unset.

### 2. Set `DATABASE_URL` for Production and Preview

Under **Settings → Environment Variables**, add `DATABASE_URL` with the Supabase **transaction pooler** URI (port `6543`), for both **Production** and **Preview**. It is server only: never put it behind a `NEXT_PUBLIC_` prefix.

The app runs as short lived serverless functions, so it uses the transaction pooler, with prepared statements off and a pool of one (see [Environment Variables](./environment-variables.md#appswaitlistenv)).

### 3. Run the Waitlist Entry migrations against Supabase first

Create the `waitlist_entries` table, with its `welcome_emailed_at` column, before the first deploy takes Waitlist Entries. Run this before the code that uses the column is live: the signup inserts into the table, and recording a sent email updates that column. From the monorepo root:

```sh
DATABASE_URL='<session pooler or direct connection URI>' pnpm --filter @resonory/db db:migrate
```

This runs `drizzle-kit migrate`, which applies every pending migration in `packages/db/migrations`, including `0007_create_waitlist_entries` and `0008_add_welcome_emailed_at_to_waitlist_entries`. Point it at the **session pooler** or the **direct connection** (port `5432`), not the transaction pooler the app uses: migrations need a session that lasts the whole run. One of them, `0015_create_item_embeddings`, enables the pgvector extension (`vector`), so the database has to offer it; Supabase does. See [Database](./database.md) for the migration workflow.

### 4. Add `resonory.com` and `www.resonory.com`

Under **Settings → Domains**, add `resonory.com` and `www.resonory.com`. Pick one as the primary and let Vercel redirect the other to it. Vercel then shows the DNS records each domain needs (typically an `A` record for the apex and a `CNAME` for `www`); add exactly those in Cloudflare and wait for Vercel to mark both domains valid. Vercel issues the HTTPS certificates itself.

The page's metadata uses `https://resonory.com` as its base URL, so the Open Graph image and canonical links point there whichever domain is primary.

### 5. Enable Web Analytics

Under the project's **Analytics** tab, click **Enable**. The app already renders Vercel's `<Analytics />` component, so data starts arriving after the next deploy. It sets no cookies, so the page needs no cookie banner.

### 6. Verify `resonory.com` in Resend

In Resend, add `resonory.com` as a domain. Resend then shows the DNS records to add, DKIM and SPF among them. Add each one in Cloudflare exactly as shown, with any `CNAME` set to **DNS only** (not proxied), then wait until Resend marks the domain verified: usually within 15 minutes, and up to 72 hours. Leave open and click tracking off, which is the default. If the domain has no DMARC record yet, add one as well: a `TXT` record named `_dmarc` with the value `v=DMARC1; p=none;`. The Welcome email is sent from `hello@resonory.com`, so nothing sends until this is done.

### 7. Create an API key

In Resend, create an API key, limited to sending if that's offered. Copy it straight into Vercel in the next step. Never paste it into a chat, an issue, a file in the repo or a `.env` file that could be committed.

### 8. Set `RESEND_API_KEY` for Production only

Under **Settings > Environment Variables**, add `RESEND_API_KEY` with only **Production** ticked. Leave **Preview** and **Development** unticked: an environment with the key set sends real mail, and without it the app only logs a skipped send, so previews email no one. Mark it as sensitive. Redeploy so the running build picks it up: until then, new signups are saved but get no Welcome email. See [Environment Variables](./environment-variables.md#appswaitlistenv).

### 9. Forward `hello@resonory.com` with Cloudflare Email Routing

People reply to the Welcome email and write to `hello@resonory.com` to leave the list. Resend only sends, so Cloudflare Email Routing forwards that mail to the founder's inbox. The domain's DNS has to be on Cloudflare.

1. In Cloudflare, open **Compute > Email Service > Email Routing**, onboard `resonory.com`, and accept the MX, SPF and DKIM records it adds. Leave Resend's own records alone.
2. Under **Destination Addresses**, add the inbox to forward to, and confirm it from the email Cloudflare sends there.
3. Under the domain's **Routing Rules**, create a rule that sends `hello@resonory.com` to that inbox.
4. Send a message to `hello@resonory.com` from a different account and check that it arrives.

Email Routing only receives: a reply goes out from the founder's own address, not from `hello@resonory.com`.

### 10. Before a launch, check Resend's limits

The free plan sends 100 emails a day and 3,000 a month (see [Resend notes](#resend-notes)). Signups over that are saved but get no Welcome email, and the app doesn't send it later. If you expect more, consider a paid plan before you share the link.

### 11. Turn on the keep-alive

Supabase pauses a free-tier project after about a week with too little activity, and every signup then fails. The `Waitlist keep-alive` workflow (`.github/workflows/waitlist-keep-alive.yml`) calls `GET /api/keep-alive` every 6 hours, which reads one row from `waitlist_entries`. To set it up:

1. Generate a secret with `openssl rand -hex 32`.
2. In Vercel, add it as `KEEP_ALIVE_SECRET` for **Production** only, then redeploy.
3. In GitHub, under **Settings > Secrets and variables > Actions**, add the same value as `WAITLIST_KEEP_ALIVE_SECRET`.
4. In the **Actions** tab, run the workflow once by hand and check that it passes.

A failed run usually means signups are failing too: `401` means the two secrets differ, `500` that the database didn't answer, so check whether the Supabase project is paused. The workflow can't wake a paused project; restore it from the Supabase dashboard. Check that GitHub's notification settings email you about failed workflows.

Two limits: Supabase doesn't promise that a few queries a day prevent a pause (only a paid plan does), and GitHub disables scheduled workflows in a public repository after 60 days without repository activity.

## After the first deploy

- Paste `https://resonory.com` into a link preview tool (such as [opengraph.xyz](https://www.opengraph.xyz)) and check the title, description and image.
- Share the link in a chat or on X and check the preview appears.
- Open `https://resonory.com/does-not-exist` and check it shows the branded 404 with a link back to the main page.
- Open `https://resonory.com` on a laptop and on a phone and check the forgotten save rises in above the headline and turns to "back now".
- Join with a real address and check both forms show "You're on the list." and the row appears in Supabase's `waitlist_entries` table.
- **Send check (do this last, by hand, with your own address).** Needs steps 6 to 9 done and the domain verified in Resend. Join at `https://resonory.com` with an address you own and can read, then check:
  - the email arrives from `hello@resonory.com` with the subject "You're on the Resonory waitlist";
  - it lands in the inbox, not spam (check the spam folder if it isn't there);
  - it reads as specified: "You're on the list" / "Thanks for joining. You save things because they matter; Resonory makes sure they come back when you need them." / "We'll email you once more, when early access opens. Nothing else." / "Sourav Sanjay" / "Founder, Resonory", in the page's dark look with the Resonory logo at the top and no links. The logo is served from `https://resonory.com/brand/email-logo.png`, so deploy the site before the first real send, or the logo shows as its alt text "Resonory";
  - the row's `welcome_emailed_at` in Supabase is set (it stays null if the send failed or no key is set; check the function logs for "Could not send the welcome email", with a code such as `RESEND_401` or `RESEND_403` for a refused key or domain, `RESEND_429` for a limit, or `RESEND_NO_ID` for an answer without an email id);
  - Resend's log shows the email as delivered;
  - joining again with the same address sends nothing new;
  - a message sent to `hello@resonory.com` from another account is forwarded to the founder's inbox.

  Record the result on [issue #347](https://github.com/souravdotdev/Resonory/issues/347). Then delete the test row.

## What ships with the app

- **Security headers**, set in `apps/waitlist/next.config.ts` and matching `apps/web`'s: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` denying camera, microphone and geolocation, and HSTS (see [Security](./security.md#appsweb-response-headers)).
- **Metadata**: title, description, Open Graph and Twitter tags, `robots.txt` and `sitemap.xml`; the page is indexable.
- **Icons and share image**: the favicon and home screen icon are the v2 kit's ready-made files (`src/app/favicon.ico`, `src/app/icon.svg`, `src/app/apple-icon.png`, copied from `assets/Resonory-Logo-v2/05-Favicon/`). The Open Graph image (`src/app/opengraph-image.tsx`) is generated at build time from the kit's horizontal lockup (read from `assets/Resonory-Logo-v2/`, so the build needs the whole repo) and a static Resonory Primary TTF in `src/brand/fonts/`. The header and the feature cards draw the v2 symbol inline (`src/brand/logo-mark.tsx`), and the Welcome email shows the v2 horizontal lockup from `public/brand/email-logo.png`.

## Resend notes

What Resend's own docs say about sending the Welcome email (read on 2026-12-29; confirm against the pages before relying on a number):

- **Domain verification** ([Add a domain](https://resend.com/docs/add-a-domain)). Add the DKIM and SPF records exactly as shown, with `CNAME`s not proxied. It usually takes less than 15 minutes, and up to 72 hours.
- **Tracking** ([Tracking](https://resend.com/docs/dashboard/domains/tracking)). Open and click tracking is off by default. Keep it off: the Welcome email carries no tracking.
- **Quotas** ([Account quotas and limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits)). The free plan sends 100 emails per UTC day and 3,000 a month. Over either, the API answers `429` (`daily_quota_exceeded` or `monthly_quota_exceeded`), and nothing is queued or retried.
- **Rate limit** (same page). 10 requests per second by default. The app sends one email per new signup.
- **Request and response** ([Send email](https://resend.com/docs/api-reference/emails/send-email)). `POST https://api.resend.com/emails` takes `from`, `to`, `subject`, `html` and `text`. An accepted email answers `{ "id": "..." }`.

The app never sends twice: only a new Waitlist Entry is emailed, with no retry. Any refused send, a `429` included, is logged and leaves the entry's `welcome_emailed_at` null, so those entries can be found and emailed later.

## Moving from AutoSend

Until December 2026 the Welcome email went through AutoSend. For a week after the switch, keep the AutoSend account, its DNS records and `AUTOSEND_API_KEY` in Vercel. If Resend fails in that week, go back to the last Vercel deployment from before the switch: it still has the AutoSend code and key.

After a week without problems, delete `AUTOSEND_API_KEY` from Vercel, then AutoSend's DNS records and the account. Leave Resend's records, Email Routing's and the domain's DMARC record in place.
