# Clean Architecture

The backend follows Clean Architecture as a standing rule for every code change. Read this before you add or change code in `apps/api` or `apps/worker`. Why the shape is layer-first, with use-case classes and a container, is in [ADR 0004](./adr/0004-layer-first-apps-with-use-case-classes-and-a-di-container.md). Why wire shapes are shared zod schemas, separate from the entities, is in [ADR 0001](./adr/0001-shared-zod-contracts-package.md). This doc describes the code as it is.

## The four layers

Each app is organised by layer, not by feature. The API's `src/` folder:

```
apps/api/src/
  index.ts              reflect-metadata first; createContainer(), buildApp(), listen
  app.ts                buildApp(container): plugins, error middleware, routes
  env.ts                the validated environment (Env)
  rate-limit-redis.ts   the fail-fast Redis for the rate-limit store
  rate-limit-store.ts   RateLimitRedis type and IN_MEMORY_RATE_LIMITS (side-effect free)
  di/
    tokens.ts           TOKENS: one Symbol per bound dependency
    container.ts        createContainer(): the only place concrete classes are bound
  domain/
    entities/           User.ts (User, SignInProfile), ApiKey.ts (ApiKey, CreatedApiKey), Item.ts (Item, ItemSummary, ItemRef), Tag.ts
    repositories/       IUserRepository.ts, IItemRepository.ts, ITagRepository.ts, IEmbeddingRepository.ts
    providers/          ISessionProvider.ts, IApiKeyProvider.ts, IThumbnailUrlProvider.ts, IThumbnailStore.ts, IQueueProvider.ts,
                        IEmbedder.ts
    errors/             AppError and its subclasses (barrel: @/domain/errors)
    rules/              signInDecision.ts, tagName.ts, thumbnailKey.ts, apiKeyScope.ts (pure functions), searchByMeaning.ts
                        (the minimum score and most results)
  application/
    use-cases/auth/     AdmitSignInUseCase, ResolveSignedInUserUseCase, GetMeUseCase, RequireApiKeyScopeUseCase,
                        ListApiKeysUseCase, CreateApiKeyUseCase, RevokeApiKeyUseCase
    use-cases/items/    SaveItemUseCase, ListItemsUseCase, SearchItemsUseCase, GetItemUseCase, DeleteItemUseCase
    use-cases/tags/     ListTagsUseCase, TagItemUseCase, UntagItemUseCase
    dto/auth/           MeOutput.ts, ApiKeyOutput.ts
    dto/items/          ItemCardOutput.ts (toItemCardOutput, toItemCardOutputWithThumbnailUrl), ItemDetailOutput.ts (toItemDetailOutput),
                        ListItemsOutput.ts, SearchItemsOutput.ts
    dto/tags/           ItemTagsOutput.ts (toItemTagsOutput), ListTagsOutput.ts (toListTagsOutput)
  infrastructure/
    ai/                 OpenAiCompatibleEmbedder.ts (embeds a search with the `openai` client, within 3 seconds)
    auth/               createAuth.ts, signInHook.ts, googleProfile.ts, apiKeyHeader.ts,
                        BetterAuthSessionProvider.ts, BetterAuthApiKeyProvider.ts
    database/           Database.ts (the handle type), db.ts (the runtime Drizzle instance)
    queue/              BullMqQueueProvider.ts, itemProcessingQueue.ts (the BullMQ Item processing queue)
    repositories/       DrizzleUserRepository.ts, DrizzleItemRepository.ts, DrizzleTagRepository.ts,
                        DrizzleEmbeddingRepository.ts (the closest Items to a vector)
    storage/            S3ThumbnailUrlProvider.ts (signs Thumbnail links), S3ThumbnailStore.ts (deletes them)
    mappers/            userMapper.ts, itemMapper.ts, tagMapper.ts (row -> entity)
  interface/
    routes/             auth.routes.ts, me.routes.ts, apiKeys.routes.ts, items.routes.ts, tags.routes.ts (Fastify plugins)
    controllers/        MeController.ts, ApiKeysController.ts, ItemsController.ts, TagsController.ts
    middleware/         auth.middleware.ts, error.middleware.ts
    http/               toWebHeaders.ts
```

What each layer holds:

- **`domain/`** holds the business vocabulary and nothing else. It has entities (plain interfaces, dates as `Date`), ports (`I`-prefixed interfaces: repositories for storage, providers for every other outside service), errors and pure rules. Examples of rules: `decideSignIn(deletedAt, now)` returns `allow`, `restore` or `refuse`, with `GRACE_PERIOD_DAYS = 30`. `isDeleted(user)` says whether a User is deleted. `slugifyTagName` and `TAG_NAME_PATTERN` define Tag names. `MIN_SEARCH_SCORE = 0.5` is how close an Item must be for search by meaning to find it. `MAX_TAGS_PER_ITEM = 20` and `MAX_TAGS_PER_USER = 1000` are the Tag limits. `thumbnailKeyOf` is where an Item's Thumbnail is kept, mirroring the worker's rule. The domain imports nothing outside itself.
- **`domain/errors/`** has `AppError(message, code)` with `ConflictError` (an action that clashes with what exists: a second API key, sent as `409 conflict`), `EmbedderError` (the embedding model failed; it takes no cause, since the provider's error can repeat the User's search and errors are logged), `ForbiddenError`, `NotFoundError`, `RepositoryError`, `UnauthorizedError` and `UserPermanentlyDeletedError`, and the Tag errors `InvalidTagNameError`, `ItemTagLimitError` and `UserTagLimitError`. A domain error carries a code (`AppErrorCode`), never an HTTP status.
- **`application/`** holds the use cases and their DTOs. A use case is an `@injectable()` class named `XUseCase` with one `execute(input)` method. It gets its ports through `@inject(TOKENS.X)` constructor parameters. It returns an output DTO shaped for its view (for example `MeOutput`, `ItemCardOutput`), not an entity. Input types sit beside the use case (`AdmitSignInInput`). Output DTOs sit in `dto/<feature>/`. One exception, by design: `ResolveSignedInUserUseCase` returns `{ user, apiKeyId }`, with the domain `User` entity and the id of the API key that signed the request in (null for a cookie), because the auth middleware attaches both to the request: the User for the use cases behind protected routes, the key id for the scope guard. Those use cases take the User as input (`GetMeUseCase.execute(user)`). The entity never reaches the wire: each route's use case still returns an output DTO.
- **`infrastructure/`** holds the adapters: classes and functions that implement a domain port with a real tool. Examples: `DrizzleUserRepository implements IUserRepository`, `BetterAuthSessionProvider implements ISessionProvider`, and `createAuth`, which builds the Better Auth instance with every auth option ([ADR 0003](./adr/0003-auth-lives-on-the-api-with-subdomain-cookies.md)). The row mappers (`toUser`, `toItem`, `toItemSummary`, `toTag`, `toTagLink`) turn `@resonory/db` rows into entities. Tables, the Postgres client and the Redis connection come from `packages/db` (see [Database](./database.md)).
- **`interface/`** holds the delivery mechanism (Fastify). Route plugins declare the shared request and response schemas, controllers do the HTTP work and call one use case, and middleware handles who is calling and how errors become responses. `error.middleware.ts` is the one place that maps an `AppError` code to an HTTP status and the shared error envelope. Zod validation failures become 400, and any other error becomes a generic 500 with the details only in the logs.

`di/` sits outside the four layers. It is the composition root: the only code that knows every concrete class.

Items has a domain (`Item`, `Tag`, the Tag name rule), the `IItemRepository` and `IQueueProvider` ports with their adapters, the Item card output DTO, row mappers, and use cases and routes: `SaveItemUseCase` behind `POST /items`; `ListItemsUseCase` (over `IItemRepository`, `ITagRepository` and `IThumbnailUrlProvider`) behind `GET /items`, the Library; `SearchItemsUseCase` (over `IEmbeddingRepository` and `IEmbedder`) behind `POST /items/search`, search by meaning; `GetItemUseCase` (same ports) behind `GET /items/:itemId`, one Item with its Text; `DeleteItemUseCase` (over `IItemRepository` and `IThumbnailStore`) behind `DELETE /items/:itemId`, Item deletion; `TagItemUseCase` (over `IItemRepository` and the `ITagRepository` port, `DrizzleTagRepository`) behind `POST /items/:itemId/tags`; `UntagItemUseCase` (same ports) behind `DELETE /items/:itemId/tags/:tagId`; and `ListTagsUseCase` (over `ITagRepository`) behind `GET /tags`. `IThumbnailUrlProvider`'s adapter, `S3ThumbnailUrlProvider`, signs links signed as of the start of the hour (the same link all hour, so browsers cache the Thumbnail, and valid for two hours) into the private S3 Thumbnail bucket. It's bound only when the `S3_*` settings are given; with no provider, `toItemCardOutput` gives every card a null Thumbnail URL. `IEmbedder`'s adapter, `OpenAiCompatibleEmbedder`, is bound only when the `EMBEDDING_*` settings are given; with none, `SearchItemsUseCase` finds nothing. The worker has its own copy of the adapter, which asks and checks the same way. A just-saved Item has no Thumbnail key, so `SaveItemUseCase` passes no provider. `ListItemsUseCase` signs every Thumbnail in the Library in one `resolveMany` call, then builds each card with `toItemCardOutputWithThumbnailUrl`. `IThumbnailStore`'s adapter, `S3ThumbnailStore`, deletes one Thumbnail object from the same bucket; it's bound under the same condition, and with no store `DeleteItemUseCase` deletes the Item and skips its Thumbnail object. `DeleteItemUseCase.execute(input, logger)` takes the request's logger as an argument ([ADR 0006](./adr/0006-a-shared-logger-package-with-correlation-by-argument.md)), to log a Thumbnail it couldn't delete.

## The dependency rule

![Clean Architecture layers](./diagrams/clean-architecture-layers.excalidraw.svg)

Source code dependencies point inward only:

```
interface        (routes, controllers, middleware)        ┐
infrastructure   (Better Auth, Drizzle repositories, ...)  ┘ outer: may import application and domain
        ↓
application      (use cases, DTOs)                         may import domain
        ↓
domain           (entities, ports, errors, rules)          imports nothing outside itself
```

An inner layer never imports an outer one. Domain and application code knows only the ports the domain defines, never the tool behind them. `ResolveSignedInUserUseCase` depends on `ISessionProvider`, not on Better Auth. `AdmitSignInUseCase` depends on `IUserRepository`, not on Drizzle. Use cases may import `inversify` (for `@injectable`/`@inject`), `zod` and `@resonory/shared`. `@/di/tokens` is allowed too, because it holds only Symbols.

### Lint guard

In the API, lint enforces this rule. `apps/api/eslint.config.js` sets `no-restricted-imports` on `src/domain/**` and `src/application/**`. It blocks these imports: `drizzle-orm`, `fastify` (and `@fastify/*`, `fastify-*`), `better-auth`, `postgres`, `ioredis`, `bullmq`, `@aws-sdk/*`, `openai` and `@resonory/db`. Subpaths and `import type` are blocked too. If a domain or application file imports one of them, `pnpm lint` fails:

```
src/domain/zz-demo/bad.ts
  1:1  error  'drizzle-orm' import is restricted from being used by a pattern. Domain and application never import tools. Drizzle belongs in infrastructure. Depend on a port instead  no-restricted-imports
src/application/zz-demo/bad.ts
  1:1  error  'ioredis' import is restricted from being used by a pattern. Domain and application never import tools. Redis belongs in infrastructure. Depend on a port instead  no-restricted-imports
```

To fix it, define a port in the domain and put the tool code in an infrastructure adapter. If you add a new tool library to the API, add it to the list. The guard runs in `pnpm lint` and in the pre-commit hook.

## Tokens, the container and scopes

Interfaces don't exist at runtime, so the container looks each dependency up by a token. `di/tokens.ts` exports `TOKENS`, one `Symbol` per bound dependency. A port's symbol is named after its interface (`TOKENS.UserRepository = Symbol("IUserRepository")`). Today the tokens are `Env`, `Database`, `UserRepository`, `Auth`, `SessionProvider`, `ApiKeyProvider`, `CreateApiKeyUseCase`, `ListApiKeysUseCase`, `RevokeApiKeyUseCase`, `RequireApiKeyScopeUseCase`, `ApiKeysController`, `AdmitSignInUseCase`, `ResolveSignedInUserUseCase`, `GetMeUseCase`, `MeController`, `ItemRepository`, `ItemProcessingQueue`, `QueueProvider`, `ThumbnailS3Client`, `ThumbnailSigningS3Client`, `ThumbnailBucket`, `ThumbnailUrlProvider`, `ThumbnailStore`, `SaveItemUseCase`, `ListItemsUseCase`, `GetItemUseCase`, `DeleteItemUseCase`, `EmbeddingRepository`, `Embedder`, `SearchItemsUseCase`, `ItemsController`, `TagRepository`, `TagItemUseCase`, `UntagItemUseCase`, `ListTagsUseCase`, `TagsController`, `RateLimitRedis` and `Logger`.

`di/container.ts` exports `createContainer()`, an InversifyJS `Container`. It is the only place in application code that creates an application class. It binds:

- **Constants** (`toConstantValue`): the validated `Env`, the `Database` (`db` from `infrastructure/database/db.ts`), the rate-limit Redis and the BullMQ Item processing queue (`itemProcessingQueue`).
- **The Better Auth instance** (`toDynamicValue(...).inSingletonScope()`): built once, by `createAuth(database, config, { admitSignIn })` from the bound `Env` and `Database`. Its session-create hook gets `admitSignIn` as `{ execute }`, which asks the container for a fresh `AdmitSignInUseCase` on every sign-in. The binding ends `satisfies { api: SessionApi & ApiKeyApi }`, so tsc checks that the instance still fits what `BetterAuthSessionProvider` and `BetterAuthApiKeyProvider` need.
- **Adapters and controllers as singletons** (`.to(Class).inSingletonScope()`): `DrizzleUserRepository`, `DrizzleItemRepository`, `DrizzleTagRepository`, `DrizzleEmbeddingRepository`, `BetterAuthSessionProvider`, `BetterAuthApiKeyProvider`, `BullMqQueueProvider`, `MeController`, `ApiKeysController`, `ItemsController`, `TagsController`. One instance lives for the life of the process.
- **Thumbnail signing and deleting, only when the `S3_*` settings are given**: `ThumbnailS3Client` (an AWS SDK `S3Client` built from them, `toDynamicValue(...).inSingletonScope()`), `ThumbnailSigningS3Client` (the client links are signed with: the same one, via `toService`, or a second at `S3_PUBLIC_ENDPOINT` when that's set), `ThumbnailBucket` (the bucket's name, a constant), and `S3ThumbnailUrlProvider` and `S3ThumbnailStore` as singletons. Unset, none of the five tokens is bound, and the container warns once.
- **The embedder, only when the `EMBEDDING_*` settings are given**: `Embedder`, a constant: an `OpenAiCompatibleEmbedder` over an `openai` client built from them. Unset, the token isn't bound, and the container says so once at info.
- **Use cases as transient** (`.to(Class).inTransientScope()`): each `container.get` builds a new one, so a use case never carries state from one request to the next.

Setup rules that keep this working:

- `import "reflect-metadata"` comes first in `src/index.ts` and `di/container.ts` (in the worker, in each entry point and container file), and a test that imports a decorated class imports `reflect-metadata` first.
- `tsconfig.json` sets `experimentalDecorators` but deliberately not `emitDecoratorMetadata`: esbuild (tsup, tsx) can't emit it. So every constructor parameter must name its token with `@inject(TOKENS.X)`. A parameter without one won't resolve.
- Adding a use case takes three edits: the class, its token, and its binding. A missing binding fails when something resolves it, not at compile time. `tests/unit/di/container.test.ts` resolves every `TOKENS` entry through the real `createContainer()`, which catches it.

`buildApp(container, fastifyOptions)` in `app.ts` takes the container rather than building one. Production passes `createContainer()`. Tests pass their own container with fakes (see [Testing](#testing-at-two-seams)). `buildApp` reads `Env` and `RateLimitRedis` from the container. Both are required, so a container can't quietly fall back to in-memory rate limits by leaving the Redis out: production binds the Redis, and a test container binds `IN_MEMORY_RATE_LIMITS` (`src/rate-limit-store.ts`) on purpose.

## One request through every layer: `GET /me`

A signed-in browser calls `GET /me` with its Session cookie.

1. **Interface: the route.** `interface/routes/me.routes.ts` is a Fastify plugin registered by `buildApp` with `{ container }`. It declares `GET /me` with `preHandler: authMiddleware(container)` and the response schema `MeResponseSchema` from `@resonory/shared/schemas/auth`. The handler resolves `MeController` from the container. The route file never constructs it.
2. **Interface: the middleware.** `authMiddleware` resolves a fresh `ResolveSignedInUserUseCase` from the container. It turns Node's request headers into web `Headers` (`interface/http/toWebHeaders.ts`), calls `execute({ headers })` and attaches the returned domain `User` as `request.user` and the API key's id (null for a cookie) as `request.apiKeyId`.
3. **Application: the use case.** `ResolveSignedInUserUseCase.execute` asks its `ISessionProvider` port what the request's credentials amount to: a tagged `SessionResolution` (`none`, `key-refused` with the `API_KEY_INVALID` or `API_KEY_EXPIRED` code, or `signed-in` with the User and the key's id). No Session, a refused API key (it carries that code on to the `UnauthorizedError`), or `isDeleted(user)` (a domain rule) throws `UnauthorizedError` (a domain error). Otherwise it returns `{ user, apiKeyId }`.
4. **Infrastructure: the adapter.** The container bound `ISessionProvider` to `BetterAuthSessionProvider`. It calls Better Auth's `api.getSession({ headers })`, which checks the `sessions` table on every request. When the request carries an `x-api-key`, the Session's id is that key's id, which it reports as `apiKeyId`, so a route that asks what the key may do doesn't verify it twice. It maps Better Auth's user to the domain `User` with the same `toUser` row mapper the repository uses: a missing `image` or `deletedAt` becomes null, and `image` becomes `profileImg`. Better Auth's internals stop here.
5. **Interface: the controller.** `MeController.getMe(request)` reads the User with `signedInUser(request)` and calls `GetMeUseCase.execute(user)`.
6. **Application: the output DTO.** `GetMeUseCase` is pure (it has no ports). It returns `MeOutput`: id, Display name, email, avatar URL and an ISO created time, never the deletion time.
7. **Interface: the response.** Fastify serializes `MeOutput` through `MeResponseSchema` (undeclared fields are stripped) and sends 200.

When step 3 throws `UnauthorizedError`, the error travels up to `error.middleware.ts`. It maps the code `UNAUTHORIZED` to 401 and sends the shared envelope `{ error: { code: "unauthorized", message: "You need to sign in to do that" } }`. The domain's own message never reaches the client.

Sign-in itself runs the same layers from a different front door. Better Auth's handler is mounted by `interface/routes/auth.routes.ts` under `/api/auth/*`. Just before a Session is created, its hook (`infrastructure/auth/signInHook.ts`) runs `AdmitSignInUseCase`. That use case applies `decideSignIn` through `IUserRepository` and throws `UserPermanentlyDeletedError` on refuse. The hook catches that error and turns it into Better Auth's coded `APIError` (see [Auth ADR 0001](./contexts/auth/adr/0001-soft-delete-users-with-30-day-restore.md)).

## Testing at two seams

Tests live in `apps/api/tests/unit/`, mirroring `src/`, and import through the `@/` alias. Fakes are small hand-written objects or `vi.fn()`, written inline in each test file. One exception: when one fake serves both the use-case tests and the route tests of a slice, it lives once in `tests/unit/fakes/` (today `fakes/tagging.ts`, the in-memory Items, Tags and Tag links behind the Tag use cases and routes), so the two seams can't drift apart. More detail is in [Testing](./testing.md).

- **The HTTP seam** covers everything a client can observe. `tests/unit/app.test.ts` builds the real app with `buildApp(testContainer())` and drives it with Fastify `inject`. `testContainer()` binds the real use cases and controller, a fake `ISessionProvider`, a fake `Auth` handler and a literal `Env`. It binds `RateLimitRedis` to `IN_MEMORY_RATE_LIMITS`. Tests check statuses, bodies and headers: 401 envelopes, `GET /me` output, CORS, security headers, 404 and generic 500 envelopes, and the Tag routes over the shared tagging fake (their 200 bodies, 400 for an invalid Tag name or id, 403 `forbidden` for an API key, 404 for another User's Item or Tag, 409 at the Tag limits). A test that needs an extra route (for example one that throws a domain error) adds it to the built app before calling `inject`. `tests/unit/interface/routes/auth.routes.test.ts` uses the same seam for the `/api/auth/*` mount.
- **The use-case seam** covers business behaviour without the container: `new XUseCase(fake).execute(input)`. For example, `new ResolveSignedInUserUseCase(sessionsReturning(null))` rejects with `UnauthorizedError`. `AdmitSignInUseCase` is tested against a fake `IUserRepository`, checking the changes it records and the error it throws.

Pure domain rules (`signInDecision`, `tagName`), mappers, output DTOs, infrastructure adapters (`createAuth` over a mocked database, `BetterAuthSessionProvider`, `googleProfile`, `signInHook`) and env validation are tested directly against their own inputs and outputs. `tests/unit/di/container.test.ts` resolves every token through the real `createContainer()`, with a stubbed environment, a stand-in rate-limit Redis and a stand-in BullMQ Item processing queue (ioredis connects on construction; the Postgres client only on its first query, which the test never makes). No unit test needs a database or Redis.

Below both seams, a fake can't stand in for what Postgres guarantees (unique constraints, the composite foreign keys, row locks under concurrency), so that is tested against a real, throwaway database in `tests/integration/`, through the real repository (today `DrizzleTagRepository`). These run only with `pnpm test:integration`, never with `pnpm test`. See [Testing](./testing.md#integration-tests-apps-api).

## Where new code goes

1. **A new business rule** is a pure function in `domain/rules/`, tested on its own.
2. **A new workflow** is a use case in `application/use-cases/<feature>/XUseCase.ts`, with an output DTO in `application/dto/<feature>/` if it returns something. Add its token and a transient binding.
3. **A new need from the outside world** (storage, email, a queue, a model API) is a port in `domain/repositories/` or `domain/providers/`, an adapter in `infrastructure/`, a token, and a singleton binding. The port changes first, then the adapter.
4. **A new endpoint** is a route plugin in `interface/routes/` that declares shared schemas from `@resonory/shared`. Add a controller class in `interface/controllers/` that calls one use case, bind it as a singleton, and register the plugin in `buildApp`. Protected routes use `authMiddleware(container)`, which refuses an API key with `403 forbidden` unless the route names a scope for it (the Tag routes name none, so only the web app's Session may call them), and read the User with `signedInUser(request)`. They never read identity from the body. A route an API key may use passes `{ apiKeyScope: CREATE_ITEMS }` to `authMiddleware` (as `POST /items` does): the guard runs `RequireApiKeyScopeUseCase` with the key id `authMiddleware` attached, which asks `IApiKeyProvider.scopesOfKey` and refuses a key without the scope with `403 forbidden`; a route that names no scope is closed to keys (Auth ADR 0002).
5. **A new error case** (`ConflictError` is the latest) is an `AppError` subclass with a new `AppErrorCode`. Add the code to `statusOfCode` in `error.middleware.ts` (it is a `Record`, so tsc forces this).

Don't create empty layer folders ahead of time. A folder appears with its first file.

## The worker

`apps/worker` has the API's tooling: its own `WORKER_TOKENS` (`src/di/tokens.ts`) and one container per worker (`createProcessingContainer()` in `src/di/processingContainer.ts`, `createTaggingContainer()` in `src/di/taggingContainer.ts`, `createEmbeddingContainer()` in `src/di/embeddingContainer.ts`, over the shared `src/di/commonBindings.ts`), `reflect-metadata` loaded first in each entry point (`itemProcessing.ts`, `itemTagging.ts`, `itemEmbedding.ts`), `experimentalDecorators` and the `@/` alias in its `tsconfig.json` (mirrored in `vitest.config.ts`), tests in `tests/unit/` (and Postgres-backed ones in `tests/integration/`), and the same lint guard in its `eslint.config.js` (Drizzle, BullMQ, Postgres, Redis, htmlparser2, linkedom, Readability, sharp, the AWS SDK (`@aws-sdk/*`), `openai` and `@resonory/db` are refused in `src/domain/` and `src/application/`). It fills in the same four layers; only the front door differs: a job arrives instead of an HTTP request, and a processor replaces the controller.

```
apps/worker/src/
  itemProcessing.ts     the processing worker's entry point: reflect-metadata first; createProcessingContainer(), then startWorker with createItemProcessingWorker
  itemTagging.ts        the tagging worker's entry point: reflect-metadata first; createTaggingContainer(), then startWorker with createItemTaggingWorker
  itemEmbedding.ts      the embedding worker's entry point: reflect-metadata first; createEmbeddingContainer(), then startWorker with createItemEmbeddingWorker
  backfillEmbeddings.ts the backfill command's entry point, not a worker: createBackfillContainer(), backfillEmbeddings(), then close everything and end
  startWorker.ts        the boot and shutdown every entry point shares: ping Redis, start the worker, close worker, extras, Redis on SIGINT/SIGTERM
  di/                   tokens.ts (WORKER_TOKENS), commonBindings.ts (logger, Redis, repositories),
                        processingContainer.ts, taggingContainer.ts, embeddingContainer.ts, backfillContainer.ts
  domain/
    entities/           Item.ts (the fields Processing needs; ItemRef; ItemMetadata; ItemPreview, the
                        type, metadata and Thumbnail key from an Item's own save; ReadyItem, what
                        Processing learned: the ItemPreview plus Text; TaggableItem, the excerpt AI
                        tagging sends, and TAGGING_TEXT_LENGTH, how much Text it holds; EmbeddableItem,
                        the words that are embedded, and EMBEDDING_TEXT_LENGTH, how much Text they
                        hold; Item types and statuses),
                        Embedding.ts (EmbeddingInput, a text and its position; Embedding, its vector),
                        PageHead.ts (a page head's extracted tags)
    repositories/       IItemRepository.ts (findById, findTaggable, findEmbeddable, markReady (false when
                        the Item is gone), markFailed),
                        ITagRepository.ts (listNames, listRejectedNames, applyAsAi),
                        IEmbeddingRepository.ts (replaceForItem: false when the Item is gone; findUnembedded: a batch
                        of the Ready Items without Embeddings)
    providers/          IUrlFetcher.ts (fetchPage → FetchedPage: html | file | unsuccessful),
                        IJsonFetcher.ts (fetchJson), IOEmbedProvider.ts (fetchOEmbed),
                        IImageFetcher.ts (fetchImage), IThumbnailResizer.ts (toCardThumbnail),
                        IThumbnailStore.ts (put, delete), IPageHeadParser.ts (parseHead: an already-captured
                        page's HTML → PageHead, the same shape IUrlFetcher's HtmlPage carries, so
                        already-rendered content (issue #143/#145) skips the fetch but not this step),
                        ITextExtractor.ts (extractText: an already-captured page's HTML → its
                        main-content text, or null), ITagSuggester.ts (suggestTags: the model's raw
                        Tag names for an Item), IEmbedder.ts (embed: one vector per text), IQueueProvider.ts
                        (enqueueTagItem, enqueueEmbedItem)
    rules/              thumbnailCandidates.ts (which images, in which order), thumbnailImage.ts
                        (the one list of accepted image formats), magicBytes.ts (file signatures, shared
                        with itemTypeFromMagicBytes.ts), thumbnailKey.ts,
                        itemTypeFromUrl.ts, knownSites.ts (the known-site table, with each site's oEmbed
                        endpoint, Text extractor and post-id pattern), knownTextSource.ts (which
                        known-site Text extractor reads a page, and the post it reads), itemTypeFromExtension.ts, itemTypeFromResponse.ts,
                        itemTypeFromContentType.ts, itemTypeFromMagicBytes.ts, mediaType.ts,
                        itemTypeFromJsonLd.ts, itemTypeFromOpenGraph.ts, itemTypeFromTwitterCard.ts,
                        oEmbed.ts (which endpoint to ask, oEmbed types), pageMetadata.ts,
                        parsedUrl.ts, collapseWhitespace.ts, itemText.ts (an Item's Text: normalised,
                        capped), failedItemType.ts (the Item type a Failed Item keeps: its own, or a Link), tagName.ts and tagLimits.ts (copies of the API's), aiTagNames.ts
                        (cleans the model's answer), embeddingInputs.ts (what to embed for an Item, by position),
                        passages.ts (a Text split into passages)
                        (pure functions)
  application/
    use-cases/items/    ProcessItemUseCase, FailItemUseCase, SweepStuckItemsUseCase, TagItemUseCase, EmbedItemUseCase,
                        BackfillEmbeddingsUseCase
    dto/items/          ProcessItemResult.ts, FailItemResult.ts, SweepStuckItemsResult.ts, TagItemResult.ts,
                        EmbedItemResult.ts, BackfillEmbeddingsResult.ts
  infrastructure/
    database/           Database.ts, db.ts
    http/               SafeUrlFetcher.ts, publicAddress.ts (the guarded fetch), readBody.ts (bounded body
                        reads), looksLikeHtml.ts (sniffs a body without a Content-Type),
                        parsePageHead.ts (htmlparser2), HtmlPageParser.ts (`IPageHeadParser` over
                        parsePageHead, for already-captured content), ReadabilityTextExtractor.ts
                        (`ITextExtractor` with Readability over linkedom, and the one map from a
                        known-site extractor's name to its reader), xPostText.ts (an X post's words
                        from its captured page), domText.ts (the DOM node shape and the walk that
                        reads a node as text, shared by both), GuardedOEmbedProvider.ts
                        (oEmbed over IJsonFetcher)
    images/             SharpThumbnailResizer.ts (the card Thumbnail, with sharp)
    storage/            S3ThumbnailStore.ts, s3StorageEnv.ts (the optional S3_* settings, all or
                        none; unset, no store is bound)
    repositories/       DrizzleItemRepository.ts, DrizzleTagRepository.ts (applyAsAi: Item lock, then
                        User lock, one transaction), DrizzleEmbeddingRepository.ts (replaceForItem: Item lock,
                        one transaction), ownedBy.ts (the Item-scoped `where` they share)
    queue/              BullMqQueueProvider.ts, itemTaggingQueue.ts and itemEmbeddingQueue.ts (the queues
                        produced onto), failFastRedis.ts (the backfill's Redis connection, which gives up),
                        workerLimitsEnv.ts (WorkerLimits, and workerLimitsEnv: each queue's
                        <PREFIX>_CONCURRENCY / _RATE_LIMIT_* / _LOCK_DURATION_MS; describeWorkerLimits,
                        the boot log field), itemProcessingQueue.ts (the Item processing queue, held to
                        register the sweep), stuckItemSweepEnv.ts (ITEM_PROCESSING_STUCK_AFTER_MS /
                        _SWEEP_INTERVAL_MS) and stuckItemSweepSchedule.ts (the sweep job's name and data,
                        and scheduleStuckItemSweep), envSettings.ts (the positive-integer parsing both env
                        readers share)
    ai/                 OpenAiCompatibleTagSuggester.ts (the `openai` client, JSON mode), aiTaggingEnv.ts
                        (the optional AI_TAGGING_* trio; no key, no suggester is bound),
                        OpenAiCompatibleEmbedder.ts (the `openai` client, plain floats, 25 texts a call), embeddingEnv.ts
                        (the optional EMBEDDING_* pair, both or neither; unset, no embedder is bound)
  interface/
    itemProcessingWorker.ts  createItemProcessingWorker (the BullMQ Worker on the Item processing queue) and
                        its `failed` handler (the final failure marks the Item Failed)
    itemTaggingWorker.ts     createItemTaggingWorker (the BullMQ Worker on the Item tagging queue) and
                        its `failed` handler (the final failure only logs)
    itemEmbeddingWorker.ts   createItemEmbeddingWorker (the BullMQ Worker on the Item embedding queue) and
                        its `failed` handler (the final failure only logs)
    backfillEmbeddings.ts    backfillEmbeddings, what the backfill command runs and logs, and its options
    workerOptions.ts         workerOptions, the BullMQ `Worker` options every factory builds from `WorkerLimits`
    onJobFailed.ts           handleFailedJob, the `failed` handler skeleton every worker shares (logging, final-failure detection)
    processors/         processItem.processor.ts, processItemFailed.processor.ts,
                        sweepStuckItems.processor.ts (the repeating sweep job),
                        tagItem.processor.ts, tagItemFailed.processor.ts (only logs: the Item stays Ready),
                        embedItem.processor.ts, embedItemFailed.processor.ts (only logs, too)
```

| Part           | In the API                    | In the worker                                                   |
| -------------- | ----------------------------- | --------------------------------------------------------------- |
| Front door     | route + controller            | a BullMQ Worker per queue + a processor                         |
| Input check    | the route's zod schema        | `XPayloadSchema.safeParse(job.data)` in the processor           |
| Business logic | use case                      | use case                                                        |
| Tokens         | `TOKENS` in `apps/api/src/di` | the worker's own `WORKER_TOKENS` and container                  |
| Queue names    | n/a                           | constants from a shared queue entry point, no typed-out strings |

- **The API enqueues through a port.** `SaveItemUseCase` depends on `IQueueProvider` in the domain, and `BullMqQueueProvider` in infrastructure implements it. The port takes its own `ProcessItemRequest`; the adapter maps it to the shared job payload. The use case never imports `bullmq`; the lint guard blocks it. The worker enqueues the same way: `ProcessItemUseCase` queues AI tagging and embedding through its own `IQueueProvider` (`enqueueTagItem`, `enqueueEmbedItem`), implemented by its own `BullMqQueueProvider`.
- **One worker per queue.** `interface/itemProcessingWorker.ts` creates the BullMQ `Worker` for the Item processing queue, `interface/itemTaggingWorker.ts` the one for the Item tagging queue and `interface/itemEmbeddingWorker.ts` the one for the Item embedding queue; each is started by its own entry point as its own process, with its own composition root. The Item tagging and Item embedding queues carry one job name each, so their workers have no job-name switch. The Item processing queue also carries the repeating stuck-Item sweep job (`sweep-stuck-items`), so its worker switches on the job name (Process Item, sweep) and throws `UnrecoverableError` for a name it doesn't know. Each file also holds its worker's `failed` handler, which logs each failed attempt and, once BullMQ has no attempt left (`job.finishedOn` is set: the last retry, or a stall), runs that queue's final-failure step: `processItemFailed` for Processing (a use case like any processor, marking the Item Failed; the handler runs it for a Process Item job only, by the job's name, so a failed sweep job or an unknown job only logs), `tagItemFailed` for tagging and `embedItemFailed` for embedding (they only log). A failure in one worker touches nothing another owns (see [Items ADR 0005](./contexts/items/adr/0005-processing-and-ai-tagging-have-their-own-queues-and-worker-processes.md)).
- **Each worker's limits come from its own environment prefix.** `infrastructure/queue/workerLimitsEnv.ts` reads `ITEM_PROCESSING_*`, `ITEM_TAGGING_*` and `ITEM_EMBEDDING_*` once in the entry point, and the `interface/` factories take the plain `WorkerLimits` shape (a type-only import from `infrastructure/queue/workerLimitsEnv`). That import direction is allowed: `interface/` and `infrastructure/` are the same outer tier, and only the type crosses, so a factory never reads `process.env`.
- **A processor is a thin controller.** It lives in `interface/processors/`. It parses `job.data` with the payload's zod schema (an invalid payload throws `UnrecoverableError`), maps it to the use case's input, and calls `container.get<XUseCase>(WORKER_TOKENS.XUseCase).execute(input)`. Errors from the use case pass through, so BullMQ retries.
- **The worker has its own `di/tokens.ts` and one container per worker process.** The processing container (`di/processingContainer.ts`) builds the page fetcher, parsers, Process Item and Fail Item use cases and a producer onto the Item tagging and Item embedding queues, with no AI client; the tagging container (`di/taggingContainer.ts`) builds the database access, the Tag Item use case and the tag suggester, and the embedding container (`di/embeddingContainer.ts`) the database access, the Embed Item use case and the embedder, with no fetcher. What they share (logger, Redis, repositories) lives in `di/commonBindings.ts`, so each worker boots with only the dependencies it uses. The backfill command, which runs once and ends, has a container of its own (`di/backfillContainer.ts`) without those shared bindings, because their Redis connection never gives up.
- **Two test seams, as in the API.** The processor seam drives a worker factory (`createItemProcessingWorker`, `createItemTaggingWorker`, `createItemEmbeddingWorker`) with fake jobs and a test container whose use case is a stand-in; use cases are tested with `new XUseCase(fake)`.

Payload schemas and queue names go in `@resonory/shared/schemas/queue` (today `ITEM_PROCESSING_QUEUE`, `PROCESS_ITEM_JOB`, `ProcessItemJobSchema`, `ITEM_TAGGING_QUEUE`, `TAG_ITEM_JOB`, `TagItemJobSchema`, `ITEM_EMBEDDING_QUEUE`, `EMBED_ITEM_JOB`, `EmbedItemJobSchema`, each queue's name beside the job it carries). See [Queue](./queue.md).
