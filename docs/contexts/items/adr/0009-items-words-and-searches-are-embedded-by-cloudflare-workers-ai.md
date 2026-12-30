# Items' words and Users' searches are embedded by Cloudflare Workers AI

Search by meaning compares what a User searches for with what their Items are about. Both have to be turned into vectors by the same embedding model, and Resonory doesn't run one, so they are sent to a hosted one: `@cf/baai/bge-m3` (1,024 dimensions, many languages) on Cloudflare Workers AI, through its OpenAI-compatible endpoint and the `openai` client AI tagging already uses. Implementation: issue #328.

What goes to Cloudflare:

- **Each Item's title and description**, once the Item is Ready.
- **Each Item's Text, up to its first 100,000 characters**, so a detail deep in a long article or video can be found. It goes as passages of about 2,000 characters that overlap by about 200, each with the Item's title.
- **What a User types into search**, each time it's searched by meaning.

This plainly includes pages behind a paywall or a sign-in: the extension captures what the User's own browser shows, and that Text is sent like any other. It's also far more than the 4,000-character excerpt AI tagging sends ([ADR 0004](./0004-ai-tagging-sends-an-item-excerpt-to-a-third-party-model.md)), which this doesn't change. The Source URL, Tags, Thumbnail and anything naming the User are never sent. Each call covers one Item of one User, or one search, in line with [ADR 0003](./0003-nothing-read-from-a-users-captured-page-is-shared-across-users.md): nothing is shared or cached by URL.

It's being built in steps. Titles and descriptions (#330) and Text (#333) are sent; searches (#331) follow under this same decision.

The model and its dimensions are one constant in code (`EMBEDDING_MODEL` and `EMBEDDING_DIMENSIONS` in `@resonory/db/schema`), not settings: vectors from two models can't be compared, so the API and the worker must never disagree. Each Embedding records its model.

## The provider's terms

Read on 2026-12-30:

- **Training.** Cloudflare says it doesn't use content processed by Workers AI to train models ([Data usage](https://developers.cloudflare.com/workers-ai/platform/data-usage/)).
- **Retention.** The same page says inputs and outputs of standard requests aren't kept once the answer is delivered. The exceptions are features that store content (asynchronous batches, AI Gateway's logs or cache), none of which Resonory uses, and what Cloudflare must analyse or keep for its legal obligations. It may keep metadata without the content: account, model, times, sizes, token counts and error codes. The [model's page](https://developers.cloudflare.com/workers-ai/models/bge-m3/) marks it as Cloudflare-hosted with zero data retention.
- **Endpoint.** Embedding models answer at `/v1/embeddings` under `https://api.cloudflare.com/client/v4/accounts/<account-id>/ai/v1` ([OpenAI compatible API endpoints](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/)).
- **Limits.** 3,000 embedding requests a minute ([Limits](https://developers.cloudflare.com/workers-ai/platform/limits/)) and a 60,000-token context window (the model's page). At most 100 texts a request, by the model's [batch input schema](https://developers.cloudflare.com/workers-ai/models/bge-m3/batch-input.json).
- **Cost.** 1,075 neurons per million input tokens, with 10,000 neurons a day free, so about 9.3 million tokens. On the free plan, calls past that fail until 00:00 UTC ([Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)), with a `429` ([Errors](https://developers.cloudflare.com/workers-ai/platform/errors/)).
- **Dimensions.** 1,024, from the [model's own card](https://huggingface.co/BAAI/bge-m3); Cloudflare's pages don't say.

Not confirmed, because the docs don't say and no call has been made with a real account yet:

- That the OpenAI-compatible endpoint takes 100 texts too. The schema giving that number describes Cloudflare's own request format.
- Whether the 60,000 tokens are for one text or the whole request. The model's card says 8,192 tokens for one text. So the worker sends at most 25 texts a request (`MAX_TEXTS_PER_CALL`): 25 full passages with their titles stay under 60,000 tokens even at a token a character, as in Chinese, and well under 100 texts.
- That the endpoint accepts `encoding_format: "float"` and gives each vector its `index`, as OpenAI's does. The worker relies on both, and an answer in another shape is an error, never a wrongly stored Embedding.

## Considered Options

- **Only the title and description, or AI tagging's excerpt**: much less private reading leaves Resonory, but a detail deep in a long Item can't be found, and a vague title ("Thoughts on Tuesday") finds nothing.
- **Running the model ourselves**: nothing leaves Resonory, but it's another service to host, size and keep up, too much before there are Users. bge-m3 is openly licensed (MIT), so this stays possible later without changing the model.
- **Groq, already used for AI tagging**: one provider fewer, but its [models page](https://console.groq.com/docs/models) lists no embedding model (read 2026-12-30).
- **A provider's own closed model** (OpenAI's or Google's, for example): it would tie every stored Embedding to that provider, where bge-m3 can be run elsewhere. Their terms and prices weren't compared for this decision.

## Consequences

- Most of what a User reads and keeps, and what they look for, passes through a second third party. The privacy policy must name it before real Users arrive, and the terms above must be read again then.
- Resonory never logs an Item's words or a search.
- The key and base URL are optional: without them nothing is sent, Items get no Embeddings and everything else works.
- Items saved before this decision are sent too, once an operator runs the backfill (issue #334).
- Changing the model means embedding every Item again, which the backfill also does. Changing provider while keeping bge-m3 only means a new key and base URL, if the provider names the model the same.
- Sending anything more (Source URLs, Tags, Thumbnails), or using a Cloudflare feature that stores content, needs a new ADR.
