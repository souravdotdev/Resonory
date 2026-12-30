# Feature Roadmap

Versions match the [product plan](../product-plan.md). Resonory is a "save anything, never organise" library whose differentiator is **Resurfacing**: bringing forgotten saves back when they're relevant. Saving happens through the browser extension ([ADR 0007](./adr/0007-v1-capture-is-a-browser-extension-not-paste-a-link.md)). Organisation is Tags only: no folders, no Collections.

## V1.0 — Save and find (public paid launch)

Target: about 8–10 weeks from December 2026.

| Feature                                                    | State                                              |
| ---------------------------------------------------------- | -------------------------------------------------- |
| Google sign-in                                             | Built                                              |
| Chrome extension: one-click save of the current page       | Built                                              |
| Processing: Item type, title, description, Thumbnail, Text | Built                                              |
| AI tagging                                                 | Built ([Tags](./tags.md#ai-tagging))               |
| Library grid with word search and Tag filter               | Built                                              |
| Add Tags to an Item and take them off in the web app       | Built (in the Item view)                           |
| Delete an Item in the web app                              | Built (from its card and in the Item view)         |
| Create and revoke an API key in the web app (Settings)     | Built (one key, 1-year expiry, create-only)        |
| Connect the extension without creating an API key by hand  | Not built                                          |
| Chrome Web Store listing                                   | Not built                                          |
| Item view                                                  | Built                                              |
| Embeddings of Items' titles, descriptions and Text         | Built ([Queue](./queue.md#embedding))              |
| Backfill of Embeddings for Items saved earlier             | Built ([Queue](./queue.md#backfilling-embeddings)) |
| Search by meaning over the API                             | Built ([API](./api.md#post-itemssearch))           |
| Search by meaning in the web Library                       | Not built                                          |
| Related Items, on the Item view and right after saving     | Not built                                          |
| Billing and a capped free tier (cap and price undecided)   | Not built                                          |
| User deletion with its permanent purge                     | Not built                                          |

## V1.1 — It finds you (about 4 weeks after V1.0)

- **Search Cues:** when a search on Google, Bing or DuckDuckGo matches something saved, show it in a panel beside the results, or as a desktop notification if the User prefers. Free Users get Cues too.
- **Cue feedback:** "not useful", to tune matching.

## V1.2 — More ways back

- **"Already saved" marker:** the extension icon shows that the current page is in the Library. The check runs on the User's computer, so addresses aren't sent. Chrome will warn that the extension can read browsing history.
- **Reminders:** by email or browser notification, the User's choice.
- **Cues from page titles,** opt-in ([ADR 0002](./adr/0002-cues-send-only-search-queries-and-page-titles.md)).

## V1.3 — Your moment with it

- Save highlighted text
- A one-line "why I saved it" note
- The moment in a video

## V2 — Use what you saved

- **Research trails:** Items saved in one sitting about the same thing, grouped automatically
- **Ask your Library:** answers written only from the User's own saves, with sources
- **Basic analytics:** how much was saved, resurfaced and opened. Recording opens starts here, not earlier.

## V3 — Everywhere, and kept

- A kept copy of each saved page
- Mobile apps with share sheet capture
- Safari and Firefox extensions
- Import tools (browser bookmarks and others)
- AI summaries
- Richer Text: speech-to-text, captions beyond YouTube, podcast transcripts, more Post extractors

## Later

- Search by date, brand or colour
- Recipe, product, handwriting and image-text recognition
- Pins, focus mode
- Offline access, Apple Shortcuts and widgets

## Removed

Decided in December 2026, so they aren't proposed again without a new reason:

- Weekly Rediscover digest email
- New-tab rediscovery
- Graph view and links between Items
- Uploads and text notes
- Shareable spaces
- Topic clustering, Smart spaces and duplicate detection (Research trails and the "already saved" marker cover the need)

## Not a version — day-one principles

**Privacy-first, no ads, no tracking.** It shapes the data model and business model from V1: private storage with expiring links, data scoped to each User, real User deletion, and Cues that send only search queries and page titles ([ADR 0002](./adr/0002-cues-send-only-search-queries-and-page-titles.md)).
