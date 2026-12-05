# Getting Started

## Prerequisites

- Node.js 24 (`.nvmrc`; the root `package.json` requires ≥24, and CI reads the same `.nvmrc`). With nvm or fnm, `nvm use` / `fnm use` picks it up
- pnpm (`corepack enable` or install directly — root `package.json` pins `packageManager: pnpm@10.13.1`)
- Docker (for local Postgres + Redis)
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

- **Postgres 17** on `localhost:5433` (db `resonory`, user/pass `postgres`/`postgres`)
- **Redis 7** on `localhost:6380`, started with `maxmemory-policy noeviction`: BullMQ needs its keys never evicted, or queued Processing jobs can silently disappear
- **SeaweedFS** with its S3 API on `localhost:8334`. Its dev-only credentials (access key `resonory-dev`, secret `resonory-dev-secret`) are checked in at `infra/seaweedfs/s3.json`; they're not secrets and work only against this local server
- **`seaweedfs-init`**, a one-shot service that creates the private `thumbnails` bucket once SeaweedFS is healthy, then exits. It leaves an existing bucket alone, so running `docker compose up -d` again is always safe

Postgres, Redis and SeaweedFS each keep their data in a volume, so it survives restarts. Stop them with `docker compose down`; add `-v` to also drop the volumes, which resets the database, the queue and every stored Thumbnail together.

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

Thumbnails are kept in Supabase Storage, in the same Supabase project as the dev database. It's optional: without it the worker runs and Items simply have no Thumbnails. To turn it on, create the bucket **once** in the dev project (the worker never creates it):

1. In the Supabase dashboard, open **Storage → New bucket**.
2. Name it `thumbnails` and leave **Public bucket** off: it must be private (Thumbnails are meant to be read only through links the API signs).
3. No policies are needed: the worker uploads with the service role key, which bypasses row-level security.

Or, in the SQL editor:

```sql
insert into storage.buckets (id, name, public) values ('thumbnails', 'thumbnails', false);
```

Then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `apps/worker/.env` (see [Environment Variables](./environment-variables.md#appsworkerenv)). Thumbnails land at `thumbnails/{userId}/{itemId}.webp`, one object per Item, in its User's folder (see [Queue](./queue.md#thumbnails)).

### Wiping the old shared Thumbnails (once)

Before #216, Thumbnails were kept once per page, in the bucket's `shared/` folder, and Items pointed at them. Nothing reads them any more, and there is no migration for them: they are dev data, wiped once by hand in every project (hosted or [local](#local-supabase-optional)) and database that has them.

1. **Delete the objects.** In the Supabase dashboard (or local Studio), open **Storage → `thumbnails`**, select the `shared` folder and delete it. Use the dashboard or the Storage API, not SQL: deleting rows from `storage.objects` leaves the files behind, and newer projects refuse it outright.
2. **Clear the keys.** In the database `DATABASE_URL` points at (`psql`, or the Supabase SQL editor for a Supabase database):

   ```sql
   update items set thumbnail_key = null where thumbnail_key like 'shared/%';
   ```

   Those Items stay Ready, with no Thumbnail.

Leftover per-URL preview entries in Redis (`url-preview:*`) need nothing: nothing reads them, and they expire within 7 days.

## Local Supabase (optional)

Thumbnail storage normally uses your hosted dev project (above). You can run Supabase on your machine instead with the [Supabase CLI](https://supabase.com/docs/guides/local-development): its local stack includes Storage, and the worker and API only need a Supabase URL, a service role key and the private `thumbnails` bucket, so they don't care that the stack is local. Docker must be running. Nothing in the repo depends on this; it is a way to work on Thumbnails without touching a hosted project.

1. **Ports.** Every local Supabase stack defaults to the same ports (`54321` API, `54322` database, `54323` Studio), so two stacks on one machine collide. This repo's `supabase/config.toml` therefore moves every port into the `553xx` range: `55321` API, `55322` database, `55323` Studio, `55324` Inbucket (test mail), `55327` analytics, `55320` shadow database and `55329` pooler, with `project_id = "Resonory"`. It can run beside a stack on the defaults. If something else already uses one of these, change it in the file.
2. **Start it** from the repo root (`supabase/config.toml` already exists):

   ```bash
   supabase start    # starts the stack, including Storage
   supabase stop     # stops it
   ```

3. **Create the `thumbnails` bucket, private.** The worker never creates it. In local Studio (`http://127.0.0.1:55323`) open **Storage → New bucket**, name it `thumbnails` and leave **Public bucket** off. Or run the same SQL as above in Studio's SQL editor. Recent CLI versions can also create it from `supabase/config.toml` (a `[storage.buckets.thumbnails]` table with `public = false`), which runs on `supabase start` and `supabase db reset`.
4. **Point the apps at it.** Run `supabase status` for the API URL and the service role (secret) key, then set both in **`apps/worker/.env`** and **`apps/api/.env`**: the worker uploads Thumbnails, and the API signs the Library's Thumbnails for `GET /items` and deletes an Item's Thumbnail with it (`DELETE /items/:itemId`).

   ```
   SUPABASE_URL=http://127.0.0.1:55321
   SUPABASE_SERVICE_ROLE_KEY=<the local service role key from supabase status>
   ```

   This is the local stack's own key, not your hosted project's. Never commit it.

5. **Check a Thumbnail is stored.** Save a link whose page has an image, with the worker running. The Thumbnail is stored at `thumbnails/{userId}/{itemId}.webp` in local Storage (see it in Studio), one object per Item. With the API running, `GET /items` gives its card a 1-hour signed link pointing at `http://127.0.0.1:55321`; the web app doesn't show Thumbnails yet.

Good to know:

- **Local Storage is separate from the hosted project.** It holds only what you upload locally; Thumbnails already in the hosted project don't appear, and local Items would need reprocessing to get them there.
- **The database is a separate choice.** Storage doesn't need to share a database with Resonory. By default `DATABASE_URL` stays on the Docker Postgres (port `5433`) or your hosted dev project. To use the local Supabase database instead, set `DATABASE_URL` to its connection string (`supabase status` shows it, port `55322` with this config) in the three `.env` files and run `pnpm db:migrate` against it.
- **Switching back.** Put the hosted project's `SUPABASE_URL` and service role key back in the two `.env` files. With either variable unset, Thumbnails are simply off.

## Running the apps

```bash
pnpm dev
```

Runs `dev` in every app in parallel via Turborepo (`apps/web` on Next.js's default port, `apps/api` on `PORT` from its env, `apps/worker` with no HTTP server, loading `apps/worker/.env` and running both workers: the processing worker on the Item processing queue and the tagging worker on the Item tagging queue). Turborepo's terminal UI (`"ui": "tui"` in `turbo.json`) shows all three side by side.

To run just one app: `pnpm --filter web dev` (or `api`, `worker`). `pnpm --filter worker dev` starts both workers; to run only one, use `pnpm --filter worker dev:processing` or `pnpm --filter worker dev:tagging` (Items still become Ready without the tagging worker, and get no AI Tags until it runs). For production, `pnpm --filter worker build`, then `start` (both) or `start:processing` and `start:tagging` as separate processes (see [Queue → Running the workers](./queue.md#running-the-workers)).

## Other common commands

```bash
pnpm build             # production build for every app (tsup for api/worker, next build for web)
pnpm lint              # eslint across every package
pnpm check-types       # tsc --noEmit across every package
pnpm test              # vitest run across every package, no database needed — see docs/testing.md
pnpm test:integration  # the API's and the worker's Postgres-backed tests (needs the Compose Postgres)
pnpm format            # prettier --write across the repo
pnpm format:check      # prettier --check (CI-style, no writes)
```

All of these (except `format`/`format:check`, which run Prettier directly rather than through Turborepo — see [Code Quality](./code-quality.md)) are Turborepo tasks, so results are cached and only re-run for packages whose inputs actually changed. `test:integration` is the exception: never cached, since its result depends on the database.

**Running the integration tests.** With `docker compose up -d` running, `pnpm test:integration` (or `pnpm --filter api test:integration` / `pnpm --filter worker test:integration`) creates a throwaway database on the Compose Postgres for each test file (`resonory_test_<random>`), runs every migration in it, and drops it afterwards, even when a test fails. Your `resonory` database isn't touched, and nothing needs migrating first. To use another server, set `TEST_DATABASE_URL` to a connection string for it (any database the user can connect to; the throwaway ones are created next to it), e.g. `TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres pnpm test:integration`. See [Testing](./testing.md#integration-tests-apps-api) and [the worker's](./testing.md#integration-tests-apps-worker).

These same checks (plus commit-message linting) also run automatically in CI on every push and PR — see [Code Quality](./code-quality.md#continuous-integration).

`apps/api`'s `start` script (`node dist/index.js`) and `apps/worker`'s `start:processing` and `start:tagging` scripts (`node dist/itemProcessing.js` and `node dist/itemTagging.js`) now actually work — `pnpm build` bundles them with `tsup` rather than emitting raw `tsc` output, specifically to solve two compounding problems plain `tsc` couldn't: Node's ESM resolver needs explicit `.js` extensions on relative imports (which the source doesn't have), and every `@resonory/*` workspace package is plain TypeScript that was never compiled — plain `node` can't execute it at all, only bundler-based tools (`tsx` in dev, `tsup` in production) can. See [Architecture](./architecture.md#monorepo-layout) for the full explanation.

## Smoke-testing the API

What runs today is auth, saving a URL and detecting its Item type from the URL (see [Queue](./queue.md)):

1. `docker compose up -d`
2. Configure and apply `.env` + migrations as above, including the Google OAuth client from [Environment Variables](./environment-variables.md)
3. `pnpm --filter api dev`
4. `curl http://localhost:4000/health` returns `{ "status": "ok" }`, and `curl http://localhost:4000/me` returns `401` in the `unauthorized` error envelope — see [API](./api.md)
5. Sign in with Google through `POST /api/auth/sign-in/social`, then `GET /me` with the Session cookie returns the signed-in User
6. `POST /items` with the Session cookie and `{ "url": "https://youtu.be/dQw4w9WgXcQ" }` returns `201` with a Processing Item card. With the worker running (`pnpm --filter worker dev`), the Item is `ready` with type `video` within seconds and the worker logs `[worker] Item <id> is Ready as video`

## Signing in and creating an API key from the browser console

There's no sign-in page anywhere in `apps/web` yet (see [#143](https://github.com/souravdotdev/Resonory/issues/143)) — Google is the only sign-in method, and the API key the extension needs is created by calling its endpoint directly, not through any UI. Until a real sign-in page and key-management UI exist, this is how to get a Session and a key locally.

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
   await fetch("/api/auth/api-key/create", { method: "POST" }).then((r) => r.json());
   ```

   Copy `key` from the response immediately — per [`@better-auth/api-key`](https://www.npmjs.com/package/@better-auth/api-key)'s `enableSessionForAPIKeys` design (see [ADR for #143](https://github.com/souravdotdev/Resonory/issues/143)), the raw value is never retrievable again; only its hash is stored (`packages/db/src/schema/apiKeys.ts`). This is the key to paste into the extension's popup.

Once you're signed in this way, any other authenticated request from that same `localhost:4000` tab (e.g. `POST /items`) carries the Session cookie automatically — no need to repeat the sign-in for every request, only once per browser session (or whenever the cookie expires/is cleared).

### Doing the same thing in Bruno

`apps/api/bruno/` has a [Bruno](https://www.usebruno.com/) collection covering the same flow, for testing outside a browser console: "1. Sign In (Google)" (still needs a real browser for the consent screen — Bruno copies the resulting Session cookie out of DevTools, same as above), "2. Get Session", "3. Create API Key" (its post-response script stashes the raw key into the `apiKey` environment variable automatically), and "Create Item (with API key)" to prove the key actually authenticates. "Create Item (with session)" saves an Item with the Session cookie and stores its id in `itemId`, and the Tags folder runs the Tag routes against it in order: "1. Tag an Item" (stores the Tag's id in `tagId`), "2. List Tags", "3. Take a Tag off an Item", and "4. Tag an Item (API key refused)", which expects the web-Session-only 403. The Items folder also deletes that Item: "Delete Item" (204, no body), "Delete Item (already deleted)" (404) and "Delete Item (API key refused)" (403); run "Create Item (with session)" again for a fresh `itemId` afterwards. Each request's docs tab lists the edge cases to try by hand. Keep values like `itemId`, `tagId`, `apiKey` and `sessionCookie` in the Local environment, never in a request's Vars tab: Bruno saves request vars into the committed `.bru` file, where they override the environment (breaking the chain above) and can leak a secret. Open the collection, select the "Local" environment, and set the `sessionCookie` secret variable per the first request's docs tab.
