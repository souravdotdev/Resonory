# Architecture

![System context](./diagrams/system-context.excalidraw.svg)

## Monorepo layout

![Workspace dependencies](./diagrams/workspace-dependencies.excalidraw.svg)

Managed with [pnpm workspaces](https://pnpm.io/workspaces) + [Turborepo](https://turborepo.com). Two top-level groups:

```
apps/
  web/      Next.js frontend (sign-in and the Library)
  api/      Fastify API, organised by layer (ADR 0004):
              src/domain/          entities, ports (repositories/, providers/), errors, pure rules
              src/application/     use-case classes (XUseCase) and their output DTOs
              src/interface/       Fastify routes, controllers and middleware
              src/infrastructure/  adapters: Better Auth, Drizzle repositories, row mappers
              src/di/              tokens.ts and container.ts (the InversifyJS container)
  worker/   Background-job processes (one per queue: Item processing, Item tagging), the same layers as the API
              src/domain/          the Item entity, the Item repository port, the URL rules
              src/application/     ProcessItemUseCase, FailItemUseCase, SweepStuckItemsUseCase, TagItemUseCase
              src/interface/       itemProcessingWorker.ts, itemTaggingWorker.ts (a BullMQ Worker and its failed handler each), processors/
              src/infrastructure/  adapters: the Drizzle database and Item repository
              src/di/              tokens.ts (WORKER_TOKENS), commonBindings.ts, processingContainer.ts, taggingContainer.ts
  extension/ WXT Chrome MV3 extension: a toolbar click captures the page (and a YouTube video's
              captions) and saves it with POST /items and the User's API key (see docs/extension.md)
  waitlist/ Next.js waitlist home page and POST /api/waitlist, organised by feature (ADR 0005):
              src/waitlist/        request schema, WaitlistStore port, Drizzle adapter, handler factory,
                                   EmailSender port with its AutoSend and logging adapters, the Welcome
                                   email builder, the signup form and the signup state its forms share
              src/app/             the routes (page, privacy page, 404), OG/icon images,
                                   and the logo-only header and dashed-rule footer every page shares
              src/screen/          the home page: its composition, the hero's forgotten save and the closing call to action
              src/screen/features/ the features section: the bento grid, FeatureCard (on beUI's Card) and
                                   one file per card (its copy and illustration); story.ts holds the
                                   rest/play variants every illustration loops on hover
              src/components/      beUI's Card (motion/card.tsx), which frames the feature cards
              src/motion/          the reduced motion preference (reduced-motion.ts) and the one spring curve (spring.ts)
              src/lib/             cn()
              src/brand/           brand colours (DESIGN.md's tokens for non-CSS code), the v2 logo mark,
                                   the static font for generated images

packages/
  shared/             zod request/response schemas for web <-> api; depends only on zod
                      (subpaths ./schemas/common, ./schemas/auth, ./schemas/items)
  db/                 Drizzle schema for every table (./schema), the Postgres client (./client),
                      the Redis connection (./redis) and the drizzle-kit migrations
  logger/             Pino logger factory, env resolution, and redaction, shared by every app
  ui/                 Shared React components
  eslint-config/      Shared flat ESLint configs
  typescript-config/  Shared tsconfig bases
  vitest-config/      Shared Vitest presets (node / react)
```

`apps/*` are deployable units — each one runs as its own process. `packages/*` are internal, unpublished libraries consumed via pnpm's `workspace:*` protocol and scoped under `@resonory/*`. Apps stay unscoped (`web`, `api`, `worker`, `waitlist`) since nothing else depends on them.

Internal packages use **Just-in-Time (JIT) compilation** — they export TypeScript source directly (see each package's `exports` field in `package.json`), never compiled to JS themselves. `apps/web` (Next.js's own bundler) and `apps/api`/`apps/worker` in dev (`tsx`, esbuild-based) transpile that source on the fly, so no build step is needed just to _consume_ `@resonory/db` from `apps/api`, for example.

That's fine for anything bundler-based — but plain `node` cannot execute raw TypeScript at all (Node 20's native TS support doesn't exist; it landed in Node 22.6+/23.6+, and even then doesn't handle decorators). So `apps/api`'s and `apps/worker`'s **production** builds don't use plain `tsc` — they use [`tsup`](https://tsup.egoist.dev) (an esbuild-based bundler) via each app's `tsup.config.ts`, with `noExternal: [/^@resonory\//]` forcing the JIT workspace packages to be inlined into the output, while real npm dependencies (`fastify`, `drizzle-orm`, etc.) stay external via `skipNodeModulesBundle`. This mirrors exactly what `tsx` already does correctly in dev — same underlying esbuild resolution, just producing a deployable bundle instead of running a watcher. Two real, verified gotchas from building this: transitive npm packages used only _inside_ a bundled workspace package (`ioredis`, `postgres` and `zod` through `@resonory/db`) had to be explicitly added to the consuming app's own `dependencies` too, since pnpm's strict `node_modules` isolation means they're otherwise only resolvable from the original package's own scope, not the app's; and `apps/api` deliberately leaves `emitDecoratorMetadata` off (esbuild can't emit it), so every constructor parameter of an `@injectable()` class names its dependency with `@inject(TOKENS.X)`.

`packages/*` themselves stay JIT — no `build` script, not independently cached by Turborepo the way `apps/api`'s/`apps/worker`'s own `build` task is. Only the four deployable apps have real `build` scripts (`tsup` for api/worker, `next build` for web and waitlist).

## Why this split

![Context map](./diagrams/context-map.excalidraw.svg)

- **`apps/api`** holds all of the API's code, organised by layer rather than by feature ([ADR 0004](./adr/0004-layer-first-apps-with-use-case-classes-and-a-di-container.md)): `domain/` for the Auth and Items entities, ports, errors and rules; `application/` for the use cases (`AdmitSignInUseCase`, `ResolveSignedInUserUseCase`, `GetMeUseCase`) and their output DTOs (`MeOutput`, `ItemCardOutput`); `interface/` for the routes, controllers and middleware; `infrastructure/` for Better Auth (`createAuth`, `BetterAuthSessionProvider`), the Drizzle repositories and the row mappers; and `di/` for the container that wires them. Google sign-in through [Better Auth](https://better-auth.com) runs here ([ADR 0003](./adr/0003-auth-lives-on-the-api-with-subdomain-cookies.md)). See [Clean Architecture](./clean-architecture.md) for each layer and the dependency rule.
- **`packages/shared`** defines every request and response between `apps/web` and `apps/api` once, as zod schemas, so the two can't drift apart (see [ADR 0001](./adr/0001-shared-zod-contracts-package.md)). Its only dependency is `zod`, and it never imports domain, persistence or framework code, so the web app never pulls in server packages. It has one entry point per context: `@resonory/shared/schemas/common` (the error response, whose codes include `forbidden` for an API key on a web-Session-only route and `item_tag_limit` / `user_tag_limit` for the Tag limits, and the `paginated(schema)` helper), `@resonory/shared/schemas/auth` (the signed-in User returned by `GET /me`, and the API key shapes the web app's Settings page parses: `ApiKeySchema` for a key as the User may see it, `ListApiKeysResponseSchema` for Better Auth's key list and `CreateApiKeyResponseSchema` for a create, which alone carries the full key), and `@resonory/shared/schemas/items` (the Item card with its Tags and who applied each, the list query and paginated list response, the create-Item input and response, and the Tag routes' shapes: `TagItemSchema` and `ItemTagParamsSchema` for tagging an Item by name, `UntagItemParamsSchema` for taking a Tag off, `ItemTagsResponseSchema` for an Item's Tags after either, and `ListTagsResponseSchema` for `GET /tags`). Beside the schemas, `@resonory/shared/html` holds HTML rules two apps must apply alike: today `isJsonLdType`, which the worker's head parser reads JSON-LD by and the extension's capture keeps it by (the extension as a tested in-page copy, since its injected capture can't import). Schemas end in `Schema` and their inferred types drop the suffix (`ItemCardSchema` / `ItemCard`); a plain `Item` is always the domain entity. The API validates what it receives and filters what it sends through these schemas, and the web app's API helpers (`apps/web/src/lib/api.ts`) parse every response with them and throw on a mismatch. The API's application layer owns the explicit mapping from its entities to these shapes (for Items, `toItemCardOutput` in `apps/api/src/application/dto/items/ItemCardOutput.ts`).
- **`packages/db`** is shared infrastructure, not a feature. It declares the Drizzle schema for every table (`@resonory/db/schema`), builds the raw Postgres client (`@resonory/db/client`) and Redis connection (`@resonory/db/redis`) once rather than letting each caller open its own pool, and is the single drizzle-kit migration runner, since one Postgres database has one migration history spanning every context's tables. It knows nothing about the domain: the API's adapters import its tables and map rows to entities.
- **`packages/logger`** is the same kind of shared infrastructure, for logging: one `createLogger({ name })` factory every app's composition root calls once, owning the log format, the default verbosity per environment, and a redaction safety net, so none of that drifts between apps (see [ADR 0006](./adr/0006-a-shared-logger-package-with-correlation-by-argument.md) and [Logging](./logging.md)).

## Tech stack

**Language & runtime**: TypeScript, Node.js ≥24 (pinned to 24 in `.nvmrc`, which CI also reads)

**Package management & orchestration**: pnpm (workspaces), Turborepo

**Frontend** (`apps/web`): Next.js (App Router, Turbopack dev server), React, React DOM, Tailwind v4 over the shared `@resonory/ui` theme, `sonner` (the toasts), `@radix-ui/react-dropdown-menu` (the profile menu: it brings the focus handling, Escape, outside-press and keyboard a menu needs, and escapes the sticky bar) `@phosphor-icons/react` (the Library's icons, regular weight) and `lucide-react` (the vendored Stageshow kit's `Icon` draws with it, and the toast icons). Routes sit in two groups: the sign-in screen at `/sign-in` has the whole viewport, and the signed-in pages (`(library)`: the Library at `/dashboard`) sit behind `SessionGate` (`apps/web/src/app/(library)/session-gate.tsx`): it asks `GET /me` (`fetchCurrentUser`) before showing anything, with a loading state meanwhile (`components/session-checking.tsx`, which the sign-in screen shows too while it asks the same question, so a signed-in User never sees the screen); `unauthorized` sends the visitor to `/sign-in?next=<path>` (and back after Google: `lib/return-path.ts` only honours same-origin relative paths, and sign-in carries the destination in the callback and error addresses it gives the API); any other failure is an error toast with a "Try again" action over an empty page area, never taken for signed out. The web app shows every error as a sonner toast, never as text in the page: one `Toaster` (`components/toaster.tsx`, styled as DESIGN.md's Toast, the same look as the waitlist's) is mounted in the root layout, and `lib/notify.ts` raises them (`showFailure`: an error toast that stays until closed, with a stable `id` so a re-run effect replaces it instead of stacking; `clearFailure`; `showNotice` for a plain one; and `tryFailure` for anything the User can try again (sign out, save, start Google sign-in, re-check the Session), which gives each try its own `id` and removes the last try's toast when a new one begins: sonner removes a dismissed toast over the next frame or two, and a failure raised under the same `id` inside that window was removed with it, which a local API's fast answer to a retry hit). The root address `/` has no page of its own: `app/page.tsx` redirects it to `/dashboard` (the path is `DASHBOARD_PATH` in `lib/routes.ts`), and sign-in lands there unless the visitor was after another page. The gate wraps the pages in the signed-in shell (`app-top-bar.tsx`: the logo mark alone, no wordmark (`components/logo-mark.tsx`, which the sign-in screen uses too), linking to `/dashboard`, and the profile button, the User's avatar alone, which opens the menu in `profile-menu.tsx` with their Display name, email, "Settings" (the API key page) and "Sign out"; there is no Save button and no name beside the avatar). Signing out is `signOut` in `lib/api.ts` (`POST /api/auth/sign-out` with the Session cookie), then `/sign-in`; a failure is an error toast. The gate also exposes `useSession()` so a page whose API call answers `unauthorized` mid-use (the Library list, the API key page) can send the User to sign-in; `endSessionOrFail` (`end-session-or-fail.ts`, beside the gate) is the one place that branch lives: `unauthorized` ends the Session, any other failure runs the page's own error handling. Settings has one page, "API key" at `/settings/api-key` (`API_KEY_SETTINGS_PATH` in `lib/routes.ts`; `settings/api-key/` under `(library)`, so it sits behind the gate): a Guided setup of three steps (create, copy, paste into the extension) with Revoke under "Manage". It is built on the web app's API key calls in `lib/api.ts`, all with the Session cookie and parsed with the shared schemas: `fetchApiKey` (`GET /api/auth/api-key/list`, showing the newest key if a User holds several), `createApiKey` (`POST /api/auth/api-key/create` with an empty body; the full key it returns is kept in memory and shown once; if a create fails the page lists the keys again, since the key may have been made although its answer was lost, and shows one it finds as lost rather than offering Create) and `revokeApiKey` (`POST /api/auth/api-key/delete`; a 404 `KEY_NOT_FOUND` counts as revoked, since the key is already gone). Revoke asks first in `components/delete-confirm-dialog.tsx`, a hand-rolled modal `alertdialog` (focus to Cancel, Tab trapped, Escape and the scrim cancel, focus back to the element given as `returnFocusRef`) that takes the danger `Button` variant for its confirm. Better Auth's own endpoints (`/api/auth/*`) don't answer in the common error envelope, so `toApiError` in `lib/api.ts` maps a bare 401 with no envelope to the `unauthorized` code, for every caller of it. The web app has no page for saving a link: V1 capture is the browser extension (ADR 0007), and the paste-a-link page that was here is gone. The Library list's first load failing is an error toast with a "Try again" action that loads it again; the page stays blank until a try works. Pages fetch in the browser, since the Session cookie lives there (ADR 0003); the shell's content area is as wide as the app (1440px) with no padding and fills the viewport under the top bar (a flex column in the gate), and each page sets its own padding. The empty Library centres its 400px column in it with auto margins, so it sits in the middle of the space under the bar; a Library with Items starts at the top. The top bar's header has an optional second row that a page fills through a portal into an element the shell provides by context (`header-row.tsx`); the Library puts its search field there (56px bar plus the 40px field and 12px below it: 108px). The Library page (`library-items.tsx`) shows the User's Items as a masonry of cards (`library-grid.tsx`, with the column count, height estimate and placement in `library-layout.ts`) under a search field in the header row (`library-search-field.tsx`, matching in `library-search.ts`) beside a Tag rail, which becomes a "Tags" button and panel below 1024px (`library-rail.tsx`, filtering and counts in `library-tags.ts`). Search and the Tag filter run in the browser over the whole Library, which `GET /items` returns unbounded (root ADR 0008), and live in the page's state only. With no Items it shows the empty Library (`empty-library.tsx`): V1 capture is the Chrome extension (ADR 0007), so it says so and offers "Add to Chrome", which opens `CHROME_WEB_STORE_URL` (`extension-link.ts`, null until the extension has a Chrome Web Store listing, when it raises a plain "not there yet" toast instead). The API has no signal for "this User had Items and deleted them all", so a User who has is told from a new one per browser: `had-items.ts` writes `resonory:library-had-items:<user id>` to `localStorage` whenever the Library shows an Item and reads it when the list is empty (every access guarded; storage that is blocked, cleared, or another browser or device reads as a new User and shows the first run again). While empty, the page asks the API again when the window regains focus and every 10 seconds, so the first Item replaces the empty state without a reload. A durable fix would be an API field (for example a lifetime-saves marker on `GET /items` or `GET /me`), not built. The sign-in screen's faux app picture is built with the Stageshow kit, vendored in `apps/web/src/components/stageshow/` (MIT, with its `LICENSE` and `NOTICE.md`; only the files that picture imports, unchanged but for a header, and skipped by ESLint and Prettier; its scene lives with the screen in `apps/web/src/app/sign-in/`, and its two photographs are the waitlist's own, copied to `apps/web/public/photos/`).

**Backend API** (`apps/api`): Fastify, `@fastify/cors`, `@fastify/helmet`, `@fastify/rate-limit`, Zod (validation via `fastify-type-provider-zod`), Better Auth, `tsx` (dev runtime), `tsup` (build)

**Worker** (`apps/worker`): BullMQ (two workers, consuming the Item processing and Item tagging queues), InversifyJS + `reflect-metadata`, `tsx` (dev runtime), `tsup` (build)

**Browser extension** (`apps/extension`): [WXT](https://wxt.dev) (Chrome Manifest V3, file-based entrypoints, hot-reloading dev server)

**Dependency injection** (`apps/api`, `apps/worker`): InversifyJS + `reflect-metadata`, one container in the API (`src/di/container.ts`) and one per worker process in the worker (`src/di/processingContainer.ts`, `src/di/taggingContainer.ts`) — see [Clean Architecture](./clean-architecture.md)

**Database** (schema and migrations in `packages/db`, queries in `apps/api`'s infrastructure layer): Drizzle ORM, drizzle-kit (migrations/studio CLI), `postgres` (postgres.js driver), PostgreSQL 17 (Docker)

**Redis** (connection in `packages/db`): ioredis, Redis 7 (Docker, `maxmemory-policy noeviction`, see [Queue](./queue.md#redis-must-never-evict-keys)); today it backs the API's rate-limit store

**Logging** (`packages/logger`): Pino, `pino-pretty` (dev only) — see [Logging](./logging.md)

**Linting**: ESLint 9 (flat config), `typescript-eslint`, `eslint-config-next`, `eslint-config-prettier`

**Formatting**: Prettier 3

**Thumbnail storage** (`apps/api`, `apps/worker`): a private S3-compatible bucket, reached through the AWS SDK's S3 client (`@aws-sdk/client-s3`, plus `@aws-sdk/s3-request-presigner` in the API to sign links) and configured by the `S3_*` settings: SeaweedFS locally, a Railway Bucket in production ([Items ADR 0008](./contexts/items/adr/0008-thumbnails-are-kept-in-a-private-s3-compatible-bucket.md), [Environment Variables](./environment-variables.md#thumbnail-storage-s3-settings))

**Local infra**: Docker Compose (Postgres 17, Redis 7, and SeaweedFS with its S3 API and a one-shot `seaweedfs-init` that creates the `thumbnails` bucket; see [Getting Started](./getting-started.md#local-services))

See [Code Quality](./code-quality.md) for how lint/format/type-check are wired together, and [Getting Started](./getting-started.md) for running everything locally.

## Architectural pattern

This project follows **Clean Architecture** (ports-and-adapters), strictly and as a standing convention for every future change — not just the current code. Dependencies point inward only: infrastructure (Fastify, Better Auth, Drizzle) depends on the use-case layer, never the reverse, and a lint rule stops `domain/` and `application/` from importing framework or database code. See [Clean Architecture](./clean-architecture.md) for the full layer breakdown, the dependency rule, and where new code should go.

This wasn't the original design. The project started with routes calling Drizzle/BullMQ directly, a deliberate simplification for early v1 scope, then moved through a stage organised by technical layer across packages, then through feature packages that each held their own domain, use cases and adapters. Those were dissolved into `apps/api`'s layers ([ADR 0004](./adr/0004-layer-first-apps-with-use-case-classes-and-a-di-container.md)), with the shared infrastructure (Drizzle schema, migrations, Postgres and Redis connections) in one `packages/db`. `apps/api/src/di/container.ts` is the composition root: it binds every port to its adapter, and the routes and controllers stay thin, only calling use cases.
