# API

Fastify server in `apps/api`, organised by layer (see [Clean Architecture](./clean-architecture.md)). Entry point `src/index.ts`, which builds the DI container (`src/di/container.ts`) and passes it to `buildApp` (`src/app.ts`).

Base URL locally: `http://localhost:4000` (from `PORT` in `apps/api/.env`).

Today the API serves `GET /health`, Better Auth's routes under `/api/auth/*`, `GET /me`, `POST /items` (save a URL), `GET /items` (the User's Library), `POST /items/search` (search by meaning), `GET /items/:itemId` (one Item with its Text), `DELETE /items/:itemId` (Item deletion), `GET /tags` (list the User's Tags), `POST /items/:itemId/tags` (tag an Item by name) and `DELETE /items/:itemId/tags/:tagId` (take a Tag off an Item). The other Item endpoint (retry) comes in a later spec, built on the same schema wiring described below.

## Shared schemas: one definition of every request and response

Every request and response between `apps/web` and `apps/api` is defined once, as a zod schema in `packages/shared` (see [ADR 0001](./adr/0001-shared-zod-contracts-package.md)). The package depends only on zod and has one entry point per context:

- `@resonory/shared/schemas/common`: shared shapes, such as the error envelope (`ErrorResponseSchema`).
- `@resonory/shared/schemas/auth`: the signed-in User (`MeResponseSchema`).
- `@resonory/shared/schemas/items`: Item shapes, such as the create-Item input (`CreateItemSchema`), the Item card (`ItemCardSchema`), the Library's response (`ListItemsResponseSchema`), the search by meaning request and response (`SearchItemsSchema`, `SearchItemsResponseSchema`), the one-Item params and response (`GetItemParamsSchema`, `ItemDetailSchema`: the card plus `text`), the delete-Item params (`DeleteItemParamsSchema`) and the Tag requests and responses (`ItemTagParamsSchema`, `TagItemSchema`, `UntagItemParamsSchema`, `ItemTagsResponseSchema`, `ListTagsResponseSchema`).
- `@resonory/shared/schemas/queue`: not HTTP, but the API ↔ worker contract: the Item processing, Item tagging and Item embedding queue names, the job names and their payloads (see [Queue](./queue.md)).

Naming: zod schemas end in `Schema` and their inferred TypeScript types drop the suffix (for example `CreateItemSchema` / `CreateItemInput`, `ItemCardSchema` / `ItemCard`). A plain `Item` is always the domain entity in `apps/api/src/domain/entities`, never a wire shape.

The same schema is used on both sides. For example, the web app's API client parses `GET /items` with `ListItemsResponseSchema`, the schema the API answers with, and the browser extension types its `POST /items` request as the shared `CreateItemInput` and takes its size limits from the same package that `POST /items` validates with. So the callers and the server never disagree. `CreateItemSchema` trims the link, requires a valid `http` or `https` URL, and allows at most 2048 characters.

### How the API uses the schemas

`buildApp` (`apps/api/src/app.ts`), before any plugin or route is registered:

- Sets the [`fastify-type-provider-zod`](https://github.com/turkerdev/fastify-type-provider-zod) validator and serializer compilers, and types the app with `ZodTypeProvider`.
- Calls `registerErrorMiddleware(app)` (`src/interface/middleware/error.middleware.ts`), which installs the global error handler and not-found handler, so every error uses the envelope below.

A route file in `src/interface/routes/` declares its schemas in `schema`, and Fastify then:

- **Validates the request** (`body`, `querystring`, `params`) before the handler runs. `request.body` and the others are typed from the schema.
- **Serializes the response** through the schema declared for that status code. This acts as an output filter: any field that the handler returns but the schema doesn't declare is stripped. So adding a field to an entity never leaks it onto the wire.

The handler itself only calls a controller (`src/interface/controllers/`), which the container builds and which calls a use case:

```ts
app.post(
  "/items",
  {
    preHandler: authMiddleware(container),
    schema: {
      body: CreateItemSchema,
      response: { 201: CreateItemResponseSchema },
    },
  },
  // request.body is CreateItemInput, already trimmed and validated
  (request, reply) => itemsController().create(request, reply),
);
```

## Error envelope

Every API error is sent in one envelope (`ErrorResponseSchema` in `@resonory/shared/schemas/common`), so the web app can handle errors in one place:

```json
{ "error": { "code": "validation_failed", "message": "The request is invalid", "details": [] } }
```

`details` is optional. When present it is a list of `{ path, message }` issues, one per field that failed validation. The `code` is always one of:

| Code                | Status | When                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `validation_failed` | 400    | The request doesn't match its schema. `details` lists each issue as `{ "path": "/url", "message": "Enter a valid http(s) link" }`. A Tag name that breaks the Tag name rule also uses it, with no `details` and a fixed message stating the rule (see [`POST /items/:itemId/tags`](#post-itemsitemidtags)). Other client errors (malformed JSON, an unsupported content type, ...) also use this code, with a fixed generic message. |
| `unauthorized`      | 401    | The request isn't authenticated.                                                                                                                                                                                                                                                                                                                                                                                                     |
| `api_key_invalid`   | 401    | The `x-api-key` header names a key that is unknown, revoked (deleted) or disabled. The extension tells the User to make a new key in Settings.                                                                                                                                                                                                                                                                                       |
| `api_key_expired`   | 401    | The `x-api-key` header names a key past its one-year expiry, and only the first request after the expiry gets this: the auth library deletes the key then, so every later request is `api_key_invalid`. Same remedy as `api_key_invalid`.                                                                                                                                                                                            |
| `forbidden`         | 403    | The request is authenticated, but not in a way the route accepts: an API key on a [web-Session-only route](#web-session-only-routes), or a key without the create-Items permission on `POST /items`.                                                                                                                                                                                                                                 |
| `not_found`         | 404    | The route or resource doesn't exist.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `conflict`          | 409    | The action clashes with what exists: creating an API key when the User already has one. See [`/api-keys`](#api-keys).                                                                                                                                                                                                                                                                                                                |
| `item_tag_limit`    | 409    | Tagging an Item that already has its 20 Tags (the AI's count too) with a Tag that isn't on it yet. See [Tag limits](#tag-limits).                                                                                                                                                                                                                                                                                                    |
| `user_tag_limit`    | 409    | Tagging an Item with a new Tag when the User already has 1,000 Tags. See [Tag limits](#tag-limits).                                                                                                                                                                                                                                                                                                                                  |
| `rate_limited`      | 429    | The client went over the rate limit (100 requests a minute, fewer on some routes, see [Security](./security.md#rate-limiting)).                                                                                                                                                                                                                                                                                                      |
| `internal`          | 500    | Anything unexpected. The message is always generic: the real error is logged on the server and never sent to the client, so no stack traces, SQL or internal hostnames leak.                                                                                                                                                                                                                                                         |

Use cases throw domain errors from `apps/api/src/domain/errors` (`AppError` and its subclasses), never HTTP errors. The error middleware maps each error's code to a status: `INVALID_TAG_NAME` → 400, `UNAUTHORIZED` and `USER_PERMANENTLY_DELETED` → 401, `FORBIDDEN` → 403, `NOT_FOUND` → 404, `CONFLICT`, `ITEM_TAG_LIMIT` and `USER_TAG_LIMIT` → 409, `REPOSITORY_ERROR` and `EMBEDDER_ERROR` → 500. Each is then sent with a fixed, safe envelope code and message: the domain code's own when it has one (`clientErrorsByCode`: `CONFLICT` takes its status's `conflict`; the two Tag limits share 409 but get `item_tag_limit` and `user_tag_limit`; `INVALID_TAG_NAME` keeps `validation_failed` but gets a message stating the Tag name rule), otherwise its status's. A domain error's own message never reaches the client.

Example validation failure:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "The request is invalid",
    "details": [{ "path": "/url", "message": "Enter a valid http(s) link" }]
  }
}
```

## Auth

![Sign-in sequence](./diagrams/sign-in-sequence.excalidraw.svg)

Three pieces, all in `apps/api`: Better Auth's own routes under `/api/auth/*` (signing in and out), the auth middleware every protected route runs, and `GET /me`, the first protected route.

### Better Auth: `/api/auth/*`

[Better Auth](https://better-auth.com) runs inside the API (`src/infrastructure/auth/createAuth.ts`) and serves every route under `/api/auth/*` (GET and POST), mounted by `authRoutes` (`src/interface/routes/auth.routes.ts`) before any other route ([ADR 0003](./adr/0003-auth-lives-on-the-api-with-subdomain-cookies.md), [Clean Architecture](./clean-architecture.md#the-four-layers)). These routes answer in Better Auth's own shapes, not the shared error envelope. The ones that matter today:

- `POST /api/auth/sign-in/social` with `{ "provider": "google", "callbackURL": "<web origin>/..." }` starts a Google sign-in and returns the Google URL to send the browser to. Any other provider gets `404 PROVIDER_NOT_FOUND`, a `scopes` field asking Google for more gets a 400, and a `callbackURL` outside the web origin is refused.
- `GET /api/auth/callback/google` is where Google sends the browser back. On the first sign-in it creates the User and their Sign-in identity. Then, before creating the Session, its session-create hook (`src/infrastructure/auth/signInHook.ts`) runs `AdmitSignInUseCase`, which applies the sign-in rules (Auth ADR 0001):
  - an active User signs in, and their Display name and avatar are refreshed from Google (a missing Google name keeps the current one; the email captured at sign-up never changes);
  - a User deleted within the 30-day Grace period is restored (the deletion time is cleared), and signs in;
  - a User deleted longer ago is refused: no Session is created, and the browser is sent to the error URL (the sign-in's `errorCallbackURL`, or Better Auth's `/api/auth/error`) with `?error=USER_PERMANENTLY_DELETED&error_description=This account was permanently deleted…`.

  On success it sets the Session cookie and redirects to the `callbackURL`.

- `GET /api/auth/get-session` and `POST /api/auth/sign-out` read and end the current Session.
- `GET /api/auth/ok` is a liveness check: `{ "ok": true }`.

Better Auth's own `/api/auth/api-key/*` endpoints (create, list, delete, update, ...) are not reachable: `authRoutes` answers any request to them, in any spelling (case, percent-encoding, repeated slashes, dot segments), with `404 not_found` before it reaches Better Auth. Keys are managed only through [`/api-keys`](#api-keys), so a browser can't ask the library for a second key, a longer life or a wider scope.

Any request to `/api/auth/*` that carries an `x-api-key` is refused with `403 forbidden` before it reaches Better Auth. `enableSessionForAPIKeys` would otherwise build a Session from the key on any of its endpoints, so a key could read its User (`get-session`), list their accounts or change them, though `GET /me` refuses it. A key belongs on `POST /items` only.

They're rate-limited more strictly than the rest of the API (see [Security](./security.md#rate-limiting)).

### The auth middleware

Every protected route declares `preHandler: authMiddleware(container)` (`src/interface/middleware/auth.middleware.ts`) and its controller reads the caller with `signedInUser(request)`. No route parses identity headers itself. The middleware runs `ResolveSignedInUserUseCase`, which asks the `ISessionProvider` port for the User of the request's Session cookie (in production `BetterAuthSessionProvider`, which checks the `sessions` table on every request), then:

- no valid Session (missing, expired, revoked or forged cookie) → `401 unauthorized`;
- an API key that is unknown, revoked or disabled → `401 api_key_invalid`, and one past its expiry → `401 api_key_expired` for the first request that meets it (the auth library deletes an expired key then, so the next is `api_key_invalid`). The session provider reports why the key failed and the use case throws `UnauthorizedError` with that code ([Auth ADR 0002](./contexts/auth/adr/0002-one-api-key-per-user-with-a-year-of-life-and-create-only-scope.md)). A key failure that isn't about the key (the auth library's own rate limit, now off) stays a plain `unauthorized`;
- a Session whose User has a deletion time → `401 unauthorized`, so a deleted User's old Sessions stop working;
- otherwise the domain User is attached to the request and the route runs.

The use case throws `UnauthorizedError`, which the error middleware sends as 401 in the standard envelope:

```json
{ "error": { "code": "unauthorized", "message": "You need to sign in to do that" } }
```

The web app's requests (`apps/web/src/lib/api.ts`) send the Session cookie with `credentials: "include"`; no identity header is sent or read. A failed call throws an `ApiError` whose `code` is the error envelope's code (null when the body isn't an envelope) and whose `status` is the HTTP status, and `fetchCurrentUser` reads `GET /me`, returning the User or `null` (signed out) on `unauthorized`; any other failure throws, so an outage isn't mistaken for being signed out.

### Web-Session-only routes

Better Auth turns a valid `x-api-key` header (the extension's) into a Session just as it does a cookie, so the guard has to say whether a key may use a route, and `authMiddleware(container)` says no: it runs `ResolveSignedInUserUseCase` first, so a request with no Session, or an invalid key, still gets `401 unauthorized`; then a request carrying an `x-api-key` header is refused with `ForbiddenError`, sent as the response below. A route is open to a key only by naming the one scope the key may use, `authMiddleware(container, { apiKeyScope: CREATE_ITEMS })` (today only [`POST /items`](#post-items)), so a route written without thinking about keys is closed to them. Today the web app's Session alone may call [`GET /me`](#get-me), [`GET /items`](#get-items), [`POST /items/search`](#post-itemssearch), [`GET /items/:itemId`](#get-itemsitemid), [`DELETE /items/:itemId`](#delete-itemsitemid), the [Tag routes](#tags) and [`/api-keys`](#api-keys):

```json
{ "error": { "code": "forbidden", "message": "That isn't allowed with these credentials" } }
```

It looks at the header because Better Auth's api-key plugin uses the key over any Session cookie sent alongside it, and reads keys from that one header only. The header name is one constant, `API_KEY_HEADER` (`src/infrastructure/auth/apiKeyHeader.ts`): `createAuth` passes it to the plugin as `apiKeyHeaders` (explicitly, not relying on the default) and sets no `customAPIKeyGetter`, and the guard reads the same constant. `tests/unit/infrastructure/auth/createAuth.test.ts` fails if the plugin ever reads keys from anywhere else, since the Web-Session-only routes would then quietly start accepting keys.

### `GET /me`

The signed-in User, in `MeResponseSchema` (`@resonory/shared/schemas/auth`). Only the web app's Session may call it (`authMiddleware(container)`, which refuses keys): a valid API key gets `403 forbidden`, since a key may only create Items. Served by `meRoutes` → `MeController` → `GetMeUseCase`, which turns the domain User into `MeOutput`.

```
200 OK
{
  "id": "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
  "displayName": "Sourav Sanjay",
  "email": "sourav@example.com",
  "avatarUrl": "https://lh3.googleusercontent.com/a/...",
  "createdAt": "2026-04-01T00:00:00.000Z"
}
```

`avatarUrl` is null when the User has no Google photo. Without a valid Session it's `401 unauthorized`.

### `/api-keys`

The routes behind the Settings "API key" page, served by `apiKeysRoutes` (`src/interface/routes/apiKeys.routes.ts`) → `ApiKeysController` → `ListApiKeysUseCase`, `CreateApiKeyUseCase` and `RevokeApiKeyUseCase`, over the `IApiKeyProvider` port (`BetterAuthApiKeyProvider`). The rules are Auth ADR 0002's: a User holds at most one key, it expires a year after it is made (set by the server; the request cannot choose it), it can only create Items, and revoking deletes it. Only the web app's Session may call them: each declares `preHandler: authMiddleware(container)`, which refuses keys, so a request authenticated by an API key is `403 forbidden` (a leaked key cannot list, replace or revoke itself) and one with no valid Session is `401 unauthorized`. They keep the app-wide rate limit. The shapes are in `@resonory/shared/schemas/auth` (`ApiKeySchema`, `ListApiKeysResponseSchema`, `CreateApiKeyResponseSchema`, `RevokeApiKeyParamsSchema`). A key never carries a secret except in the create answer.

- `GET /api-keys` → `200` `{ "apiKeys": [ { "id", "start", "createdAt", "lastRequest", "expiresAt" } ] }`: the signed-in User's key (an empty list when they have none; never anyone else's). `start` is the key's first characters (`resk_ab12`); `lastRequest` is null until it is used; `expiresAt` is an ISO time (a key past it stays listed until a request carrying it is refused, when the library deletes it and the list is empty; null only for a key made before keys expired, which the migration revoked).
- `POST /api-keys` → `201` with the same fields plus `key`, the full raw key, which exists only in this answer (the API stores a hash). It takes no body; any body sent is ignored, and the User is always the Session's. While the User already has a key, including an expired one that no request has met yet (the library deletes it on the first request after expiry, which frees the slot), it is `409 conflict` and the existing key is untouched: revoke first.
- `DELETE /api-keys/:keyId` → `204` with no body, after which a request carrying that key is refused with `401 api_key_invalid` and the User may create a new one. A key that isn't the User's, or is already revoked, is `404 not_found`, so nothing reveals whose a key is. The request has no body and so no JSON `Content-Type`.

Create checks for a key first, and a unique index on the key's User (`api_keys_reference_id_unique`) backs the check, so two creates at the same instant leave one key: the loser's insert is refused and the adapter turns that into the same `409 conflict`.

## Items

### `POST /items`

Saves a pasted URL as an Item for the signed-in User and answers straight away with its Item card, still Processing and with no Item type. Protected by the auth middleware — a Session cookie or (issue #143) an `x-api-key` header, resolved identically (see [Security](./security.md#authentication)). Served by `itemsRoutes` → `ItemsController` → `SaveItemUseCase`, which:

A key is scoped: `preHandler: authMiddleware(container, { apiKeyScope: CREATE_ITEMS })`. A request authenticated by an `x-api-key` whose key lacks the create-Items permission is refused with `403 forbidden` before anything is stored; a key made through `/api-keys` always has it. A Session-cookie request is not asked for a scope. A route that names no scope refuses every key (see [Web-Session-only routes](#web-session-only-routes)).

1. stores the Item through the `IItemRepository` port (`DrizzleItemRepository`): status `processing`, type null, the Source URL exactly as pasted after trimming. Source URLs aren't unique, so saving the same one twice creates two Items;
2. enqueues its Processing through the `IQueueProvider` port (`BullMqQueueProvider`): a Process Item job with `{ itemId, userId, html, captions }` on the Item processing queue (see [Queue](./queue.md#captured-content-the-browser-extension-path));
3. returns the Item card (`CreateItemResponseSchema`, the same shape as `ItemCardSchema`).

```
POST /items
{ "url": "https://youtu.be/dQw4w9WgXcQ" }

201 Created
{
  "id": "3b241101-e2bb-4255-8caf-4136c566a962",
  "sourceUrl": "https://youtu.be/dQw4w9WgXcQ",
  "type": null,
  "status": "processing",
  "title": null,
  "description": null,
  "thumbnailUrl": null,
  "failureMessage": null,
  "createdAt": "2026-04-01T00:00:00.000Z",
  "tags": []
}
```

**`html`** (`CreateItemSchema`, optional): the page's already-rendered HTML, as the browser extension's background script captures it from the active tab on a toolbar click (clones of `document.head`, stripped of styles, `noscript`, `template` and every script but JSON-LD, and of `document.body`, stripped of scripts, styles, `noscript`, `svg`, `iframe` and `template`, both without inline `data:` URIs; or the head alone when that's still over the cap; the worker reads the head for the title, description and Thumbnail and the body for the Item's Text) and sends alongside the URL, at most 5 Mi characters (`MAX_HTML_LENGTH`) — never typed by hand, and additive: a caller sending only `url`, as the web app still does, behaves exactly as before this field existed. Carried unchanged through the enqueued job to the worker, which then skips its own fetch for that Item entirely (see [Queue](./queue.md#captured-content-the-browser-extension-path)).

**`captions`** (`CreateItemSchema`, optional): a YouTube video's plain caption text, read by the extension from the tab the User is watching ([Browser extension](./extension.md#youtube-captions)), at most 1 Mi characters (`MAX_CAPTIONS_LENGTH`). Additive like `html`, and carried unchanged through the enqueued job; the worker uses it as the Item's Text ahead of the page's, and only alongside captured `html`: captions without it are ignored (see [Queue](./queue.md#text)).

- No valid Session or API key → `401 unauthorized`. The User always comes from the authenticated identity, never from the body.
- An API key that has expired (a key lasts a year from when it was made) is not accepted, so the first request after the expiry is `401 api_key_expired`; an unknown or revoked key, or an expired one met before, → `401 api_key_invalid` (the library deletes an expired key on that first request). The plugin's own limit of 10 requests a day per key is off; only the 30 a minute below applies.
- A missing URL, one that isn't `http`/`https`, or one over 2048 characters → `400 validation_failed` with the issue at `/url`.
- Captured content over 5 Mi characters → `400 validation_failed` with the issue at `/html`. The route sets its own request-body limit (`CREATE_ITEM_BODY_LIMIT`, derived from the schema's caps: two bytes per character plus headroom), so an oversized capture reaches the schema instead of getting Fastify's 413 from its 1 MiB default. Captions over 1 Mi characters are the same `400`, at `/captions`.
- More than 30 saves in a minute → `429 rate_limited`. `POST /items` replaces the app-wide 100 a minute with 30, counted per API key (`x-api-key`, hashed), or per client IP for a request without one, and every IP gets at most 60 a minute whatever keys it sends (see [Security](./security.md#rate-limiting)).
- If the job can't be enqueued (Redis is down), the request fails with `500 internal`. The Item is already stored and stays Processing until the processing worker's stuck-Item sweep ends it as Failed (see [Queue](./queue.md#stuck-items)); there is no retry endpoint yet.

### `GET /items`

The signed-in User's Library: every Item they've saved, newest first, Processing and Failed ones included, as Item cards. Only the web app's Session may call it: it declares `preHandler: authMiddleware(container)`, which refuses keys, like the [Tag routes](#tags) (see [Web-Session-only routes](#web-session-only-routes)). It keeps the app-wide rate limit. Served by `itemsRoutes` → `ItemsController` → `ListItemsUseCase`, which:

1. loads the User's Items through `IItemRepository.listForUser`, newest first (`created_at` descending, then id descending, so two saved at the same moment keep a stable order), over the `items_user_id_created_at_idx` index. Each comes as an `ItemSummary`, an Item without its Text: the select leaves out `extracted_text`, which can be long and which no card shows;
2. loads every card's Tags in one query (`ITagRepository.listOnItems`), each with its Tag source, oldest link first, then by Tag name;
3. signs every Thumbnail in the Library in one call (`IThumbnailUrlProvider.resolveMany`): links signed as of the start of the hour (the same link all hour, so browsers cache the Thumbnail, and valid for two hours), into the private `thumbnails` bucket. A card whose Item has no Thumbnail, or whose Thumbnail can't be signed, gets a null `thumbnailUrl`; one that can't be signed never fails the request. With no Thumbnail provider (S3 storage isn't configured), every card's `thumbnailUrl` is null;
4. returns `ListItemsResponseSchema`: `{ items: ItemCard[], nextCursor: null }`. There's no pagination yet, so every Item comes back at once and `nextCursor` is always null.

```
GET /items

200 OK
{
  "items": [
    {
      "id": "3b241101-e2bb-4255-8caf-4136c566a962",
      "sourceUrl": "https://youtu.be/dQw4w9WgXcQ",
      "type": "video",
      "status": "ready",
      "title": "Never Gonna Give You Up",
      "description": "The official video.",
      "thumbnailUrl": "http://localhost:8334/thumbnails/<userId>/<itemId>.webp?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=7200&...",
      "failureMessage": null,
      "createdAt": "2026-04-02T00:00:00.000Z",
      "tags": [{ "id": "0f1e2d3c-4b5a-4968-8776-655443322110", "name": "music", "source": "ai" }]
    },
    {
      "id": "9d7c3f0e-5b1a-4e2f-8c6d-1a2b3c4d5e6f",
      "sourceUrl": "https://example.com/gone",
      "type": "link",
      "status": "failed",
      "title": null,
      "description": null,
      "thumbnailUrl": null,
      "failureMessage": "We couldn't process this link. Try again.",
      "createdAt": "2026-04-01T00:00:00.000Z",
      "tags": []
    }
  ],
  "nextCursor": null
}
```

- A User with no Items → `200 OK` with `{ "items": [], "nextCursor": null }`.
- Any query parameter (`q`, `tagId`, `cursor`, `limit`, ...) → `400 validation_failed`: there's no filtering or pagination yet, so a client never mistakes the whole Library for a filtered one. The query is checked before auth, so this holds without a Session too.
- No valid Session → `401 unauthorized`; an invalid or expired API key → `401 api_key_invalid` or `401 api_key_expired`.
- A valid API key → `403 forbidden`.

### `POST /items/search`

Search by meaning: the ids of the signed-in User's Items closest in meaning to a search, closest first. The web Library asks it once the User pauses, and shows the Items it finds below its own word matches ([ADR 0008](./adr/0008-the-library-is-searched-and-filtered-in-the-browser-over-all-of-it.md#search-by-meaning)). It's a POST, with the search in the body, so what a User searches for stays out of addresses and access logs. Only the web app's Session may call it, like [`GET /items`](#get-items) (see [Web-Session-only routes](#web-session-only-routes)), and it has a stricter limit of 60 a minute, since each search asks the embedding provider. The body is validated by `SearchItemsSchema`: a `query` of 1 to 200 characters once trimmed. Served by `itemsRoutes` → `ItemsController` → `SearchItemsUseCase`, which:

1. embeds the query through the `IEmbedder` port (`OpenAiCompatibleEmbedder`, Cloudflare Workers AI), with the model Items are embedded with. The whole call gets 3 seconds and isn't tried again;
2. finds the closest Items through `IEmbeddingRepository.findClosestItemIds` (see [Database → Embeddings](./database.md#embeddings)) and returns their ids (`SearchItemsResponseSchema`).

```
POST /items/search
{ "query": "how to price a product" }

200 OK
{ "itemIds": ["3b241101-e2bb-4255-8caf-4136c566a962", "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f"] }
```

- An Item's score is that of its closest Embedding, as cosine similarity, so each Item appears once however many Embeddings it has. Only Items scoring at least 0.425 (`MIN_SEARCH_SCORE`) are returned, 100 at most (`MAX_SEARCH_RESULTS`): the Library adds only the closest 20 that are not word matches already, which the API can't tell; both are in `domain/rules/searchByMeaning.ts`. The minimum comes from made-up searches on the real model, where 0.5 missed 7 of 17 right Items and 0.425 missed 1; it is to be tuned on real Items (issue #335).
- An Item with no Embedding yet is never found this way.
- Ids only: the Library already holds every Item's card.
- No embedding provider configured (`EMBEDDING_*` unset) → `200` with no ids: search by meaning is off, and word search in the browser is unaffected.
- The provider failing, or taking over 3 seconds → `500 internal`. The log says which, and never the query (see [Security](./security.md#what-embedding-sends-to-cloudflare)).
- A missing, blank or too long `query` → `400 validation_failed`.
- No valid Session → `401 unauthorized`; an invalid or expired API key → `401 api_key_invalid` or `401 api_key_expired`.
- A valid API key → `403 forbidden`.

### `GET /items/:itemId`

One of the signed-in User's Items in full: its Item card plus `text`, the Item's Text. The web app's Item view reads it; the card and `GET /items` never carry Text, which can be 100,000 characters long. Only the web app's Session may call it: it declares `preHandler: authMiddleware(container)`, which refuses keys, like [`GET /items`](#get-items), so the extension's API key can save Items but never read them (see [Web-Session-only routes](#web-session-only-routes)). It keeps the app-wide rate limit. The path is validated by `GetItemParamsSchema` (an `itemId` that's a uuid). Served by `itemsRoutes` → `ItemsController` → `GetItemUseCase`, which:

1. loads the User's Item through `IItemRepository.findById(userId, itemId)`, its Text included, and throws `NotFoundError` if there's none: the Item doesn't exist, was deleted, or is another User's;
2. reads its Tags through `ITagRepository.listOnItem`, oldest link first;
3. builds its card with `toItemCardOutput`, signing its Thumbnail (null without a Thumbnail or without Thumbnail storage), and adds the Text with `toItemDetailOutput`, returning `ItemDetailSchema`.

```
GET /items/3b241101-e2bb-4255-8caf-4136c566a962

200 OK
{
  "id": "3b241101-e2bb-4255-8caf-4136c566a962",
  "sourceUrl": "https://example.com/forgetting",
  "type": "article",
  "status": "ready",
  "title": "Why we forget",
  "description": null,
  "thumbnailUrl": null,
  "failureMessage": null,
  "createdAt": "2026-07-10T08:00:00.000Z",
  "tags": [],
  "text": "The first paragraph.\n\nThe second one."
}
```

- `text` keeps its paragraphs, a blank line between them. It is `null` for an Item with no Text, as a Processing or Failed one is.
- An Item that doesn't exist, was deleted, or belongs to another User → `404 not_found`, never 403, so the API doesn't reveal whose an Item is.
- An `itemId` that isn't a uuid → `400 validation_failed`.
- No valid Session → `401 unauthorized`; an invalid or expired API key → `401 api_key_invalid` or `401 api_key_expired`.
- A valid API key → `403 forbidden`.

### `DELETE /items/:itemId`

Item deletion: permanently deletes one of the signed-in User's Items, at any point, Processing included. The Item leaves their Library, and its Thumbnail, Text, Tag links and Rejected tags go with it; the User's Tags stay. There's no undo. Only the web app's Session may call it: it declares `preHandler: authMiddleware(container)`, which refuses keys, like [`GET /items`](#get-items), so the extension's API key can save Items but never delete them (see [Web-Session-only routes](#web-session-only-routes)). It keeps the app-wide rate limit. The path is validated by `DeleteItemParamsSchema` (an `itemId` that's a uuid). Served by `itemsRoutes` → `ItemsController` → `DeleteItemUseCase`, which:

1. deletes the User's Item through `IItemRepository.delete(userId, itemId)`: one `DELETE ... WHERE id = ? AND user_id = ?`, returning whether it deleted a row. The `item_tags` and `rejected_item_tags` foreign keys cascade, so its Tag links and Rejected tags go in the same statement (see [Database](./database.md#item-deletion));
2. throws `NotFoundError` if no row was deleted: the Item doesn't exist, was already deleted, or is another User's;
3. otherwise deletes its Thumbnail object from the private `thumbnails` bucket (`IThumbnailStore.delete`, `S3ThumbnailStore`, an S3 delete) at its fixed key, `thumbnailKeyOf({ userId, itemId })` (`src/domain/rules/thumbnailKey.ts`, `{userId}/{itemId}.webp`, mirroring the worker's rule). It never reads the row's `thumbnail_key`, so an Item with a stale or null key still has its object deleted, including the one a rerun of Processing leaves behind when it ends with no Thumbnail. A missing object counts as deleted.

The row goes first, then the object. If Processing uploads a Thumbnail after the row is gone, the worker finds the Item missing and deletes that object itself. It checks at the Ready write, on a retry, and after the last attempt (see [Queue](./queue.md#an-item-deleted-mid-processing)). Only a job that stalls and never runs again leaves its upload behind.

Deleting the Thumbnail is best-effort. If the bucket fails, the request still answers 204, and the use case logs a warning on the request's logger, `"couldn't delete a Thumbnail"`, with `userId`, `itemId`, `thumbnailKey` and `err` (`describeError`), so the orphan can be found and cleaned up later. With no Thumbnail store (S3 storage isn't configured, so `TOKENS.ThumbnailStore` is unbound), the step is skipped. The API warns about that once, at boot.

Tags only the AI used that are left on no Items aren't deleted here: `GET /tags` leaves them out, and the User's next Tag creation deletes them (see [`POST /items/:itemId/tags`](#post-itemsitemidtags)).

```
DELETE /items/3b241101-e2bb-4255-8caf-4136c566a962

204 No Content
```

- Success → `204 No Content` with an empty body; the Item is gone from `GET /items` at once.
- An Item that doesn't exist, was already deleted, or belongs to another User → `404 not_found`, never 403, so the API doesn't reveal whose an Item is. Nothing is deleted, in the database or in Storage.
- An `itemId` that isn't a uuid → `400 validation_failed`.
- No valid Session → `401 unauthorized`; an invalid or expired API key → `401 api_key_invalid` or `401 api_key_expired`.
- A valid API key → `403 forbidden`, and nothing is deleted.

## Tags

This section is the endpoint reference. For the feature as a whole (the rules and why, concurrency, what's not built yet), see [Tags](./tags.md).

Tag routes are served by `tagsRoutes` (`src/interface/routes/tags.routes.ts`) → `TagsController`. Only the web app's Session may call them: each declares `preHandler: authMiddleware(container)`, which refuses a request authenticated by an API key (see [Web-Session-only routes](#web-session-only-routes)). Tag names are slugs: a name is reduced by `slugifyTagName` (`src/domain/rules/tagName.ts`), and that slug is both stored and shown, so "Machine Learning", "machine learning" and "machine-learning" are the same Tag. Tags and their links live in the `tags` and `item_tags` tables, behind the `ITagRepository` port (`DrizzleTagRepository`).

### `GET /tags`

Lists every one of the signed-in User's Tags, for a Tag picker. Served by `ListTagsUseCase` over `ITagRepository.listForUser`. Tags come most recently used first: by the latest time each was put on any Item, by the AI or the User (the latest `item_tags.created_at`). A Tag on no Items falls back to its own `created_at`, and ties go by Tag name. Upgrading an AI link to `user` keeps the link's `created_at`, so it doesn't count as a new use. A Tag only the AI ever used is left out once it's on no Items (untagging deletes one; one whose Items were deleted is stored until the User's next Tag is created, which deletes it). The query returns at most 1,000 Tags, a User's Tag limit. There's no search parameter: matching what the User types (contains, on the slugified input) is the client's job.

The response is `ListTagsResponseSchema` (`ListedTagSchema[]`): each Tag's id and Tag name, nothing else.

```
GET /tags

200 OK
[
  { "id": "0f1e2d3c-4b5a-4968-8776-655443322110", "name": "machine-learning" },
  { "id": "9d7c3f0e-5b1a-4e2f-8c6d-1a2b3c4d5e6f", "name": "spaced-repetition" }
]
```

- A User with no Tags → `200 OK` with `[]`.
- No valid Session → `401 unauthorized`; an invalid or expired API key → `401 api_key_invalid` or `401 api_key_expired`.
- A valid API key → `403 forbidden`.

### `POST /items/:itemId/tags`

Tags one of the signed-in User's Items by name. Served by `TagItemUseCase`, which:

1. reduces `name` to its Tag name; one that's empty once reduced, or longer than 50 characters, is an `InvalidTagNameError`;
2. finds the Item through `IItemRepository.findById(userId, itemId)`; no Item, or another User's, is a `NotFoundError`, checked before any Tag is created;
3. refuses a Tag that isn't on the Item yet when the Item already has 20 (`ItemTagLimitError`), checked before any Tag is created (see [Tag limits](#tag-limits));
4. finds the User's Tag with that name, or creates it (`ITagRepository.findOrCreate`); a new Tag when the User already has 1,000 is a `UserTagLimitError`. Before counting, it deletes the User's Tags only the AI used that are on no Items (left there by their Items' deletion), so those never count. Creates for one User take turns behind a lock on their `users` row, and the insert still relies on `tags_user_id_name_unique` (`ON CONFLICT DO NOTHING`, then a select), so two requests creating the same new Tag at once end with one Tag. Found or created, the Tag is the User's from then on (`tags.origin` `user`): naming a Tag only the AI had used makes it theirs, so it's kept on no Items;
5. puts it on the Item with Tag source `user` (`ITagRepository.applyAsUser`): a link the AI made becomes `user` (confirming the AI's Tag, which also makes the Tag the User's for good), and a link the User already made is left as it is, so repeating the call changes nothing. An Item deleted since step 2 is a `NotFoundError` here too: the adapter's lock on the Item's row finds no row, so the link is never attempted (and can't then fail its foreign key as a 500);
6. returns the Item's Tags after the change (`ItemTagsResponseSchema`: `ItemCardTagSchema[]`), oldest link first.

```
POST /items/3b241101-e2bb-4255-8caf-4136c566a962/tags
{ "name": "Machine Learning" }

200 OK
[
  { "id": "9d7c3f0e-5b1a-4e2f-8c6d-1a2b3c4d5e6f", "name": "spaced-repetition", "source": "ai" },
  { "id": "0f1e2d3c-4b5a-4968-8776-655443322110", "name": "machine-learning", "source": "user" }
]
```

- No valid Session → `401 unauthorized`; an invalid or expired API key → `401 api_key_invalid` or `401 api_key_expired`.
- A valid API key → `403 forbidden`, and nothing changes.
- An `itemId` that isn't a uuid, or a `name` that isn't text or is over 200 characters as sent (`MAX_TAG_INPUT_LENGTH`, checked before slugifying, so a huge string is never processed) → `400 validation_failed` with the issues in `details`.
- A name that's empty or over 50 characters once slugified → `400 validation_failed` with the message "A Tag name must be 1 to 50 characters of letters, digits, +, #, . or - (spaces become hyphens, other characters are dropped)" and no `details`, and no Tag is created.
- An Item that doesn't exist or belongs to another User → `404 not_found`, never 403, so the API doesn't reveal what exists.
- A Tag that isn't on the Item yet, when the Item already has 20 Tags → `409 item_tag_limit` ("An Item can have at most 20 Tags"), and nothing changes.
- A new Tag, when the User already has 1,000 Tags → `409 user_tag_limit` ("You can have at most 1,000 Tags"), and no Tag is created.

#### Tag limits

An Item can have at most 20 Tags (`MAX_TAGS_PER_ITEM`), and a User at most 1,000 (`MAX_TAGS_PER_USER`), both in `src/domain/rules/tagLimits.ts`. They're abuse guards that real use won't reach. Tags the AI put on an Item count towards its 20. Re-adding a Tag that's already on the Item counts against neither limit and still succeeds, and a User at 1,000 Tags can still put any of them on any Item.

The adapter enforces each limit in the same transaction as the write it guards, behind a row lock (`SELECT ... FOR NO KEY UPDATE`, which still lets foreign keys to the row be checked): `findOrCreate` locks the User's `users` row, then counts and inserts; `applyAsUser` locks the Item's `items` row, then counts and links. Concurrent requests therefore take turns and can't race past either limit. Two gaps remain:

- the database itself doesn't cap an Item's Tags: only the lock and count do. So any other writer that puts Tags on an Item (the worker's AI tagger does, see [Tags → Concurrency](./tags.md#concurrency)) must, in the same transaction as its insert, take the same lock on the Item's `items` row (`SELECT ... FOR NO KEY UPDATE`) and count the Item's links before linking, or concurrent writes can push an Item past 20;
- `TagItemUseCase` checks the Item's count early so a full Item doesn't leave a new Tag behind, but two requests racing for an Item's last slot both pass that check: the loser gets `409 item_tag_limit`, and the new Tag it created (the User's) stays on no Item, like any Tag the User applied that's taken off its last Item. Issue #173 removes this by doing the find-or-create and the link in one transaction ([Tags → Concurrency](./tags.md#concurrency)).

### `DELETE /items/:itemId/tags/:tagId`

Takes one of the signed-in User's Tags off one of their Items, whoever put it there (the AI or the User). Served by `UntagItemUseCase`, which:

1. finds the Item through `IItemRepository.findById(userId, itemId)` and the Tag through `ITagRepository.findById(userId, tagId)`; either missing, or another User's, is a `NotFoundError`;
2. deletes the link and records the Tag's name as a Rejected tag for that Item (`ITagRepository.removeFromItem`), in one transaction, whatever its Tag source. AI tagging will never put a rejected name back on that Item; the User still can. A Tag the User ever applied is kept, even when it's then on no Items, so it can be reused; a Tag only the AI ever used is deleted, in the same transaction, once it's on no Items (its Rejected tag stays). A Tag that isn't on the Item is left alone and nothing is recorded, so removing it again is harmless; a name rejected twice stays one Rejected tag (`rejected_item_tags` in [Database](./database.md));
3. returns the Item's remaining Tags (`ItemTagsResponseSchema`), oldest link first. The response doesn't mention the Rejected tag.

It locks the Item's row, then the User's, the order the worker's AI tagger takes them in, so the two can't deadlock and an untag racing the AI putting the same Tag on another Item leaves the Tag either deleted or on that Item. See [Tags → Concurrency](./tags.md#concurrency).

```
DELETE /items/3b241101-e2bb-4255-8caf-4136c566a962/tags/0f1e2d3c-4b5a-4968-8776-655443322110

200 OK
[
  { "id": "9d7c3f0e-5b1a-4e2f-8c6d-1a2b3c4d5e6f", "name": "spaced-repetition", "source": "ai" }
]
```

- No valid Session → `401 unauthorized`; an invalid or expired API key → `401 api_key_invalid` or `401 api_key_expired`.
- A valid API key → `403 forbidden`, and nothing changes.
- An `itemId` or `tagId` that isn't a uuid → `400 validation_failed`.
- An Item or Tag that doesn't exist or belongs to another User → `404 not_found`, never 403.

## `GET /health`

Liveness check.

```
200 OK
{ "status": "ok" }
```
