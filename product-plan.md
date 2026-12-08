# Resonory — Product Plan

## 1. One-liner

Save anything you find online and forget about it. Resonory organises it for you and brings it back **when you actually need it**: while you're browsing, searching or working on something related.

## 2. The Problem

People save constantly: articles, X posts, Instagram posts, links, images, PDFs, documents. They save them in different places: bookmarks, "saved" tabs in each app, screenshots, read-later lists, notes. Then they never open them again. By the next morning, they've forgotten they saved it at all.

Saving isn't the failure. **Retrieval is.** Every existing tool assumes you'll remember to come back and search. You won't, because you don't know what you've forgotten.

> Example: you save an X post about Agile principles. A week later you're searching the web for "agile retrospective formats", or for coding principles in general. The post you saved is exactly what you need, and nothing tells you it exists.

## 3. The Solution

Resonory is a "save anything, never organise" library (like [mymind](https://mymind.com)) whose core job is **Resurfacing**: bringing forgotten saves back at the right moment. You save the page you're on with one click of the browser extension. It resurfaces in three ways:

| Form              | Triggered by                               | Example                                                                        |
| ----------------- | ------------------------------------------ | ------------------------------------------------------------------------------ |
| **Cue**           | What you're doing _outside_ Resonory       | You search "agile retrospective" and a panel says "You saved 2 things on this" |
| **Related Items** | What you're looking at, or have just saved | Opening or saving an Item shows "You saved 3 similar things"                   |
| **Reminder**      | A moment _you_ chose                       | "Remind me about this in 2 weeks"                                              |

All three run on one idea: every Item is understood **by meaning** (AI tags plus embeddings), so "agile principles" and "coding principles" are recognised as related even when no words overlap.

## 4. Target User

**Anyone who saves things online and never goes back to them.** The product and messaging stay general, with no narrow launch niche. The pain is universal. Heavy savers (knowledge workers, developers, students, creators) will feel it most and are the natural early adopters, but copy speaks to the behaviour ("you saved it, you forgot it"), not to a profession.

## 5. Product Pillars

| Pillar                   | What it means                                                       | When           |
| ------------------------ | ------------------------------------------------------------------- | -------------- |
| **Effortless capture**   | One click on any page, then your highlights and notes, then mobile  | V1 → V1.3 → V3 |
| **Resurfacing**          | Saved Items come back when relevant: Related Items, Cues, Reminders | V1.0 → V1.2    |
| **Using what you saved** | Research trails, answers from your Library, basic analytics         | V2             |

No folders, ever: organisation is AI tags plus your own tags. There are no Collections to maintain.

## 6. Positioning & Competition

**mymind makes you search. Resonory finds you.**

- **mymind**: the closest product. It has beautiful save-anything and AI tags, it's privacy-first and paid-only. But retrieval is still _pull_: you have to remember to open it and search. There's no contextual resurfacing.
- **Raindrop.io**: a strong bookmark manager with collections and tags. It has no meaning-based retrieval and no resurfacing.
- **Readwise Reader**: great for articles and highlights, with spaced-repetition review of highlights. It's weak for social posts and arbitrary links, and resurfacing is on a schedule, not triggered by context.
- **Mem**: AI knowledge base, but notes-first. Capture takes more effort, and it doesn't resurface based on what you're browsing.
- **Pocket**: shut down in 2025, which left mainstream "just save it" users looking for a home.

**The wedge:** nobody resurfaces your saves _in the moment you're working on the topic_. Cues are the reason to switch, and the reason to pay.

## 7. V1.0 — Launch scope

A public paid launch, targeted about 8–10 weeks from December 2026. The [roadmap](./docs/roadmap.md) says what is already built.

**In scope:**

- Accounts: Google sign-in, and User deletion.
- **Capture:** the Chrome extension, listed on the Chrome Web Store, connected without creating a key by hand.
- **Async processing**: type detection, metadata (title, description, thumbnail), readable text extraction.
- **AI tags**, which you can add to or remove. Manual tags work too.
- **Embeddings** for every Item, powering **search by meaning** and **Related Items** (on the Item view and right after saving).
- Library grid filterable by tag, an Item view, and Item deletion.
- Billing, with a capped free tier.

**Explicitly out of V1.0:** Cues (V1.1), Reminders (V1.2), highlights and notes (V1.3), mobile (V3).

## 8. Roadmap after V1.0

| Version  | Theme                | Features                                                                   |
| -------- | -------------------- | -------------------------------------------------------------------------- |
| **V1.1** | It finds you         | Search Cues (panel or desktop notification), "not useful" feedback         |
| **V1.2** | More ways back       | "Already saved" marker, Reminders, opt-in Cues from page titles            |
| **V1.3** | Your moment with it  | Highlights, a "why I saved it" note, the moment in a video                 |
| **V2**   | Use what you saved   | Research trails, Ask your Library, basic analytics                         |
| **V3**   | Everywhere, and kept | Kept copy of pages, mobile apps, Safari and Firefox, imports, AI summaries |

The [roadmap](./docs/roadmap.md) also lists what comes later and what was removed.

## 9. Core User Flows

**Save:** click the extension on a page → it sends the page → the Item appears as _Processing_ → a worker reads its type, metadata and text, adds AI tags and an embedding → the Item becomes _Ready_ and Related Items appear.

**Related Items:** open or save an Item → see the most similar saved Items by meaning.

**Cue (V1.1):** the User searches → the extension sends only the search query (or, if opted in from V1.2, the page title) → the server embeds it and compares it with the User's Items → above a confidence threshold, and within rate limits, it returns matches → a panel beside the results, or a desktop notification → click opens the Item.

## 10. Data Model (core entities)

- **User**: Google identity, display name, email, avatar. Soft-deleted with a 30-day grace period.
- **Item**: Source URL, Item type, status (Processing / Ready / Failed), title, description, Thumbnail, extracted text.
- **Tag**: per User, applied to Items by the AI or by the User.
- **Embedding**: meaning vector for each Item, which powers search, Related Items and Cues.
- **Cue** (V1.1): which Item was surfaced, what triggered it (a query or page title, stored minimally), and whether it was marked not useful. Whether it was opened is recorded from V2.
- **Reminder** (V1.2): an Item plus the moment chosen, and whether it was sent.

There are no Collections. Organisation is tags only.

## 11. Technical Architecture

- **Web app**: Next.js.
- **API**: Fastify. Every request and response goes through the shared zod schemas in `packages/shared` (ADR 0001). The API is organised by layer, with use-case classes wired by an InversifyJS container (ADR 0004).
- **Worker**: BullMQ on Redis. It handles processing, AI tagging, embeddings, and Reminders later. Saving never waits on slow work.
- **Postgres + pgvector**: all structured data plus embeddings. No separate vector database at this scale.
- **Object storage** (S3-compatible, private bucket): Thumbnails, served through short-lived signed URLs.
- **Chrome extension**: saves Items, and from V1.1 sends Cue signals (search queries and page titles only, see ADR 0002). Matching runs on the server against the User's embeddings.
- **Email**: a transactional provider for Reminders (V1.2).

## 12. Privacy Principles

A product that watches what you browse only works if it earns trust:

- No ads, no tracking SDKs, no selling data.
- A page is sent only when you click save. For Cues, the extension sends **only search queries and page titles**, never page content. Cues are off in incognito, with a site blocklist and a one-click pause (ADR 0002).
- Your library is private: private storage, signed links that expire, and data scoped to each User.
- User deletion is real: 30-day grace period, then permanent purge.

## 13. Business Model — Freemium

**Free:** the extension and every resurfacing feature, with a capped Library.

**Paid:** unlimited Items.

The cap and the price are **undecided**, and both are needed before billing is built. Validate the price against real AI and embedding cost per User once there's usage data.

## 14. Key Risks

- **Cue fatigue**: resurfacing that feels like nagging drives Users away. Mitigate with high thresholds, rate limits, once per Item per topic, and a "not useful" button. Track dismiss rate.
- **Extension trust and store review**: a browsing-aware extension faces scrutiny from both Users and the Chrome Web Store. The narrow data boundary (ADR 0002) and clear permission copy are essential.
- **Extraction reliability**: paywalls, JS-heavy pages, and X and Instagram login walls or terms of service. This is the unglamorous 40% of the build.
- **AI cost per Item**: tagging plus embedding for every save, and an embedding for every Cue signal. Batch, cache, and watch margins.
- **Scope creep**: V1.0 already holds search by meaning, Related Items, billing and a store review. Cues wait for V1.1.
- **No evidence during V1**: opens aren't recorded until V2, so nothing shows whether resurfacing works before then.

## 15. Success Metrics

- **North star: resurfaced-and-opened rate.** The share of resurfaced Items (Cues, Related Items, Reminders) the User opens. It directly measures "saved things come back when useful".
- Weekly active savers (Users who save at least one Item a week).
- Week-4 retention.
- Cue "not useful" rate (a fatigue guardrail, from V1.1).
- Free-to-paid conversion.

The resurfaced-and-opened rate can only be measured from V2, when opens are first recorded.
