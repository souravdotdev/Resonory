# Getting Started

## Prerequisites

- Node.js 24 (`.nvmrc`; the root `package.json` requires ≥24, and CI reads the same `.nvmrc`). With nvm or fnm, `nvm use` / `fnm use` picks it up
- pnpm (`corepack enable` or install directly — root `package.json` pins `packageManager: pnpm@10.13.1`)
- Docker (for local Postgres, Redis and the SeaweedFS Thumbnail bucket)
- [gitleaks](https://github.com/gitleaks/gitleaks) (macOS: `brew install gitleaks`). The pre-commit hook scans staged changes for secrets and refuses to commit without it; see [Security](./security.md#secret-scanning)

## Install

```bash
pnpm install
```

Installs dependencies for every app and package in one pass via pnpm workspaces.

## Local services

Postgres, Redis and an S3-compatible bucket for Thumbnails run via Docker Compose, on non-default host ports (`5433`/`6380`/`8334` instead of `5432`/`6379`/`8333`) to avoid clashing with other local projects:

```bash
docker compose up -d
```

This starts:

- **Postgres 17 with pgvector** (the `pgvector/pgvector:pg17` image, which CI uses too) on `localhost:5433` (db `resonory`, user/pass `postgres`/`postgres`)
- **Redis 7** on `localhost:6380`, pinned to `maxmemory-policy noeviction` (Redis's default, made explicit): BullMQ needs its keys never evicted, or queued Processing jobs can silently disappear
- **SeaweedFS** with its S3 API on `localhost:8334`. Its dev-only credentials (access key `resonory-dev`, secret `resonory-dev-secret`) are checked in at `infra/seaweedfs/s3.json`; they're not secrets and work only against this local server. To look through the stored Thumbnails, open SeaweedFS's file browser at [localhost:8889/buckets/thumbnails/](http://localhost:8889/buckets/thumbnails/). It doesn't ask for the S3 keys, so it's bound to `127.0.0.1` and only reachable from your machine
- **`seaweedfs-init`**, a one-shot service that creates the private `thumbnails` bucket once SeaweedFS is healthy, then exits. It leaves an existing bucket alone, so running `docker compose up -d` again is always safe

Postgres, Redis and SeaweedFS each keep their data in a volume, so it survives restarts. Stop them with `docker compose down`; add `-v` to also drop the volumes, which resets the database, the queue and every stored Thumbnail together.

### Moving to the pgvector image (once)

Local Postgres ran on `postgres:17-alpine` before it moved to `pgvector/pgvector:pg17`. Both are Postgres 17, so your local database starts under the new image with its data intact: don't reset it. The new image is built on Debian instead of Alpine, though, and the two sort text differently, so the indexes on text columns are in the wrong order until you rebuild them. If your local database was created before the move:

1. Stop the API, the workers and anything else using the database
2. `docker compose up -d` — start your existing volume under the new image
3. `docker compose exec postgres psql -U postgres -d resonory -c "REINDEX DATABASE resonory"` — rebuild every index; no rows change. If Postgres is still starting, run it again after a few seconds

Don't skip step 3: Postgres shows no warning here. Until the indexes are rebuilt, a lookup by email or Tag name can miss a row that exists, and a unique constraint can let a duplicate in. (Alpine records no collation version, so Postgres has nothing to compare. For the same reason `ALTER DATABASE resonory REFRESH COLLATION VERSION`, the usual way to clear a collation version warning, fails with `invalid collation version change`. You don't need it.)

If you go back to the old image, for example on a branch from before the move, the order changes back: run step 3 again after each switch.

A database first created with the new image needs none of this. If a later image update makes Postgres warn of a `collation version mismatch` in it, run step 3, then `docker compose exec postgres psql -U postgres -d resonory -c "ALTER DATABASE resonory REFRESH COLLATION VERSION"` to clear the warning.

### Upgrading from Postgres 16 (once)

Local Postgres was 16 before it moved to 17, the version production runs. Postgres 17 can't start on a data directory written by 16, so if you set up local services before the upgrade, recreate the volume once. This wipes your local database:

1. `docker compose down -v` — stop the containers and drop the old volumes
2. `docker compose up -d` — start Postgres 17 on a new, empty volume (and SeaweedFS with its bucket)
3. `pnpm db:migrate` — apply the migrations to the new database

### Switching from the old database name

If you set up local services before the database was renamed from `cue_memory` to `resonory`, your containers still run under the old Compose project. To move over (this starts you on an empty database):

1. `docker compose -p cue-memory down` — stop the old containers
2. `docker compose up -d` — start the new ones, with a new, empty `resonory_postgres-data` volume
3. Change the database name at the end of `DATABASE_URL` from `cue_memory` to `resonory` in `apps/api/.env`, `apps/worker/.env` and `packages/db/.env`
4. `pnpm db:migrate` — apply the migrations to the new database
5. Optional: `docker volume rm cue-memory_postgres-data` — delete the old volume and its data

## Environment variables

Each app/package that needs config has its own `.env` (see [Environment Variables](./environment-variables.md) for the full reference and which values go where). Set these up before running anything that touches the database or queue.

## Database setup

Once Postgres is running and `packages/db`'s env is configured:

```bash
pnpm db:generate   # generate a migration from the current Drizzle schema
pnpm db:migrate    # apply pending migrations
pnpm db:studio     # optional: browse the database in Drizzle Studio
```

See [Database](./database.md) for the schema itself and the full migration workflow.

## Thumbnail storage

Thumbnails work locally with no setup. `docker compose up -d` starts SeaweedFS and creates the private `thumbnails` bucket (see [Local services](#local-services)), and the `S3_*` values in `apps/api/.env.example` and `apps/worker/.env.example` already point at it, so copying the examples is enough. The worker stores each Thumbnail at `{userId}/{itemId}.webp` in the bucket, one object per Item, in its User's folder (see [Queue](./queue.md#thumbnails)); the API signs hour-stable links to them for the Item cards (`GET /items`), which point at `http://localhost:8334` for the browser to load directly, and deletes an Item's Thumbnail with the Item (`DELETE /items/:itemId`).

Storage is optional and all-or-none: leave every `S3_*` setting unset (or empty) and the apps run without Thumbnails, logging a warning at boot; set only some and they refuse to start (see [Environment Variables](./environment-variables.md#thumbnail-storage-s3-settings)). Neither app ever creates the bucket.

### Clearing the old shared Thumbnail keys (once)

Before #216, Thumbnails were kept once per page, in a `shared/` folder of the old storage bucket, and Items pointed at them. Nothing reads them any more, and there is no migration for them. If your database still has Items pointing at one, clear their keys once in the database `DATABASE_URL` points at:

```sql
update items set thumbnail_key = null where thumbnail_key like 'shared/%';
```

Those Items stay Ready, with no Thumbnail. Leftover per-URL preview entries in Redis (`url-preview:*`) need nothing: nothing reads them, and they expire within 7 days.

## Running the apps

```bash
pnpm dev
```

Runs `dev` in every app in parallel via Turborepo (`apps/web` on Next.js's default port, 3000; `apps/waitlist` on 3001; `apps/extension`'s WXT dev server on 3002; `apps/api` on `PORT` from its env, 4000 by default; `apps/worker` with no HTTP server, loading `apps/worker/.env` and running its three workers: processing, tagging and embedding, each on its own queue). Turborepo's terminal UI (`"ui": "tui"` in `turbo.json`) shows them all side by side. The web app's sign-in screen is at `http://localhost:3000/sign-in`.

To run just one app: `pnpm --filter web dev` (or `api`, `worker`). `pnpm --filter worker dev` starts all three workers; to run only one, use `pnpm --filter worker dev:processing`, `dev:tagging` or `dev:embedding` (Items still become Ready without the other two, and get no AI Tags or Embeddings until those run). For production, `pnpm --filter worker build`, then `start:processing`, `start:tagging` and `start:embedding` as separate processes (see [Queue → Running the workers](./queue.md#running-the-workers)). Items saved before embedding was set up get their Embeddings from `pnpm --filter worker dev:backfill-embeddings` (see [Queue → Backfilling Embeddings](./queue.md#backfilling-embeddings)).

## Other common commands

```bash
pnpm build             # production build for every app (tsup for api/worker, next build for web)
pnpm lint              # eslint across every package
pnpm check-types       # tsc --noEmit across every package
pnpm test              # vitest run across every package, no database needed — see docs/testing.md
pnpm test:integration  # the API's and the worker's Postgres- and S3-backed tests (needs the Compose services)
pnpm format            # prettier --write across the repo
pnpm format:check      # prettier --check (CI-style, no writes)
```

All of these (except `format`/`format:check`, which run Prettier directly rather than through Turborepo — see [Code Quality](./code-quality.md)) are Turborepo tasks, so results are cached and only re-run for packages whose inputs actually changed. `test:integration` is the exception: never cached, since its result depends on the database.

**Running the integration tests.** With `docker compose up -d` running, `pnpm test:integration` (or `pnpm --filter api test:integration` / `pnpm --filter worker test:integration`) creates a throwaway database on the Compose Postgres for each test file (`resonory_test_<random>`), runs every migration in it, and drops it afterwards, even when a test fails. Your `resonory` database isn't touched, and nothing needs migrating first. To use another server, set `TEST_DATABASE_URL` to a connection string for it (any database the user can connect to; the throwaway ones are created next to it), e.g. `TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres pnpm test:integration`. The storage tests run against the Compose SeaweedFS and its `thumbnails` bucket, each run under its own key prefix, which it deletes afterwards; to use another S3 server, set the `TEST_S3_*` variables (see [Testing](./testing.md#storage-integration-tests)). See [Testing](./testing.md#integration-tests-apps-api) and [the worker's](./testing.md#integration-tests-apps-worker).

These same checks (plus commit-message linting) also run automatically in CI on every push and PR — see [Code Quality](./code-quality.md#continuous-integration).

`apps/api`'s `start` script (`node dist/index.js`) and `apps/worker`'s `start:processing`, `start:tagging` and `start:embedding` scripts (`node dist/itemProcessing.js`, `node dist/itemTagging.js` and `node dist/itemEmbedding.js`) now actually work — `pnpm build` bundles them with `tsup` rather than emitting raw `tsc` output, specifically to solve two compounding problems plain `tsc` couldn't: Node's ESM resolver needs explicit `.js` extensions on relative imports (which the source doesn't have), and every `@resonory/*` workspace package is plain TypeScript that was never compiled — plain `node` can't execute it at all, only bundler-based tools (`tsx` in dev, `tsup` in production) can. See [Architecture](./architecture.md#monorepo-layout) for the full explanation.

## Smoke-testing the API

What runs today is auth, saving a URL and detecting its Item type from the URL (see [Queue](./queue.md)):

1. `docker compose up -d`
2. Configure and apply `.env` + migrations as above, including the Google OAuth client from [Environment Variables](./environment-variables.md)
3. `pnpm --filter api dev`
4. `curl http://localhost:4000/health` returns `{ "status": "ok" }`, and `curl http://localhost:4000/me` returns `401` in the `unauthorized` error envelope — see [API](./api.md)
5. Sign in with Google through `POST /api/auth/sign-in/social`, then `GET /me` with the Session cookie returns the signed-in User
6. `POST /items` with the Session cookie and `{ "url": "https://youtu.be/dQw4w9WgXcQ" }` returns `201` with a Processing Item card. With the worker running (`pnpm --filter worker dev`), the Item is `ready` with type `video` within seconds and the worker logs `[worker] Item <id> is Ready as video`

## Signing in and creating an API key

The web app has a sign-in screen at `http://localhost:3000/sign-in` (Google is the only sign-in method), and its avatar menu has "Settings" and "Sign out".

**The usual way:** sign in, open the avatar menu, choose "Settings", and on the "API key" page (`/settings/api-key`) press "Create API key". The key is shown once, with a Copy button: copy it into the extension's popup or options page before leaving the page, because it is not shown again. The same page shows the key's start, when it was created, when it expires ("Expires on …": a key lasts a year) and when it was last used, and "Revoke" (behind a confirm step) to delete it and create another. You can hold one key at a time: Create is offered only when you have none, and the API refuses a second with `409 conflict`. A key can only save Items. Keys made before keys expired were all revoked once, so make a new one and paste it into the extension again.

**By hand, from the browser console:** the rest of this section calls the same endpoints directly, for testing the API without the web app. The sign-in steps are for a Session on the API's own origin, which the key request needs.

1. **Open a new tab at the API's own origin**, not the web app: `http://localhost:4000` (any path is fine, even a 404 page — you just need a JS context on that origin). Doing this same-origin avoids a CORS preflight on the JSON POST below, which `app.ts`'s origin allow-list (`WEB_ORIGIN` + `EXTENSION_ORIGIN`) would otherwise block.

2. **Start the Google sign-in**, in that tab's DevTools console:

   ```js
   const res = await fetch("/api/auth/sign-in/social", {
     method: "POST",
     headers: { "Content-Type": "application/json" },
     body: JSON.stringify({ provider: "google", callbackURL: "http://localhost:3000" }),
   });
   const { url } = await res.json();
   window.location.href = url;
   ```

3. **Complete the Google consent screen.** Google redirects to the API's own callback (`/api/auth/callback/google`), which is where Better Auth actually sets the Session cookie — on the `localhost:4000` origin, since `AUTH_COOKIE_DOMAIN`/`crossSubDomainCookies` isn't set locally. It then redirects to `callbackURL` (`localhost:3000`), which will likely 404 since no page handles it there yet; that's expected, the cookie's already set.

4. **Confirm the Session**, back on the `localhost:4000` tab (same-origin, so the cookie is sent automatically):

   ```js
   await fetch("/api/auth/get-session").then((r) => r.json());
   ```

5. **Create an API key** (same tab):

   ```js
   await fetch("/api-keys", { method: "POST", credentials: "include" }).then((r) => r.json());
   ```

   Copy `key` from the response immediately — per [`@better-auth/api-key`](https://www.npmjs.com/package/@better-auth/api-key)'s `enableSessionForAPIKeys` design (see [ADR for #143](https://github.com/souravdotdev/Resonory/issues/143)), the raw value is never retrievable again; only its hash is stored (`packages/db/src/schema/apiKeys.ts`). This is the key to paste into the extension's popup. The call has no body: the API sets the key's one-year expiry and create-Items scope itself, and answers `409 conflict` while you already hold a key (`GET /api-keys` shows it, `DELETE /api-keys/<id>` revokes it). Better Auth's own `/api/auth/api-key/*` endpoints are refused from outside, so they can't be used for this.

Once you're signed in this way, any other authenticated request from that same `localhost:4000` tab (e.g. `POST /items`) carries the Session cookie automatically — no need to repeat the sign-in for every request, only once per browser session (or whenever the cookie expires/is cleared).

### Doing the same thing in Bruno

`apps/api/bruno/` has a [Bruno](https://www.usebruno.com/) collection covering the same flow, for testing outside a browser console: "1. Sign In (Google)" (still needs a real browser for the consent screen — Bruno copies the resulting Session cookie out of DevTools, same as above), "2. Get Session", "3. Create API Key" (`POST /api-keys`; its post-response script stashes the raw key into the `apiKey` environment variable automatically), and "Create Item (with API key)" to prove the key actually authenticates. "Create Item (with session)" saves an Item with the Session cookie and stores its id in `itemId`, and the Tags folder runs the Tag routes against it in order: "1. Tag an Item" (stores the Tag's id in `tagId`), "2. List Tags", "3. Take a Tag off an Item", and "4. Tag an Item (API key refused)", which expects the web-Session-only 403. The Items folder also deletes that Item: "Delete Item" (204, no body), "Delete Item (already deleted)" (404) and "Delete Item (API key refused)" (403); run "Create Item (with session)" again for a fresh `itemId` afterwards. Each request's docs tab lists the edge cases to try by hand. Keep values like `itemId`, `tagId`, `apiKey` and `sessionCookie` in the Local environment, never in a request's Vars tab: Bruno saves request vars into the committed `.bru` file, where they override the environment (breaking the chain above) and can leak a secret. Open the collection, select the "Local" environment, and set the `sessionCookie` secret variable per the first request's docs tab.
