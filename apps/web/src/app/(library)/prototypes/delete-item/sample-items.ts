import type { ItemCard } from "@resonory/shared/schemas/items";

/** A flat gradient "Thumbnail" as a data URI, so the prototype needs no storage. */
function thumb(from: string, to: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** The fake Library: a mix of Items with and without a Thumbnail, Tags, and every status a delete must work on. */
export const SAMPLE_ITEMS: ItemCard[] = [
  {
    id: "i1",
    sourceUrl: "https://www.nngroup.com/articles/progressive-disclosure/",
    type: "article",
    status: "ready",
    title: "Progressive Disclosure: defer advanced features to a secondary screen",
    description:
      "Keeping rarely used options out of the first view lowers the load on first-time users.",
    thumbnailUrl: thumb("#2b3a55", "#1d1c1b"),
    failureMessage: null,
    createdAt: "2026-12-08T09:12:00.000Z",
    tags: [
      { id: "t1", name: "ux", source: "user" },
      { id: "t2", name: "interaction design", source: "ai" },
    ],
  },
  {
    id: "i2",
    sourceUrl: "https://example.com/a-very-long-path/that-keeps-going/and-going/post-48213",
    type: null,
    status: "processing",
    title: null,
    description: null,
    thumbnailUrl: null,
    failureMessage: null,
    createdAt: "2026-12-10T08:02:00.000Z",
    tags: [],
  },
  {
    id: "i3",
    sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    type: "video",
    status: "ready",
    title: "Designing for the long tail: a talk on small details that compound",
    description: null,
    thumbnailUrl: thumb("#4a2f3a", "#201f1d"),
    failureMessage: null,
    createdAt: "2026-12-05T18:40:00.000Z",
    tags: [{ id: "t3", name: "talks", source: "user" }],
  },
  {
    id: "i4",
    sourceUrl: "https://blog.example.org/postgres-partial-indexes",
    type: "article",
    status: "ready",
    title: "Partial indexes in Postgres, and the queries that quietly stop using them",
    description:
      "A walk through predicate matching, parameterised queries and why the planner sometimes declines.",
    thumbnailUrl: null,
    failureMessage: null,
    createdAt: "2026-11-29T11:05:00.000Z",
    tags: [
      { id: "t4", name: "postgres", source: "user" },
      { id: "t5", name: "performance", source: "ai" },
      { id: "t6", name: "databases", source: "ai" },
      { id: "t7", name: "indexes", source: "ai" },
    ],
  },
  {
    id: "i5",
    sourceUrl: "https://paywalled.example.com/long-read/the-economics-of-attention",
    type: null,
    status: "failed",
    title: null,
    description: null,
    thumbnailUrl: null,
    failureMessage: "We couldn't read this page. It may need a login.",
    createdAt: "2026-12-02T14:30:00.000Z",
    tags: [],
  },
  {
    id: "i6",
    sourceUrl: "https://www.example.dev/guides/keyboard-shortcuts",
    type: "post",
    status: "ready",
    title: "Keyboard shortcuts",
    description: "A short reference.",
    thumbnailUrl: thumb("#27402f", "#1d1c1b"),
    failureMessage: null,
    createdAt: "2026-11-20T07:15:00.000Z",
    tags: [],
  },
  {
    id: "i7",
    sourceUrl: "https://github.com/souravdotdev/example-repo",
    type: "code",
    status: "ready",
    title: "example-repo: a tiny reference implementation of an outbox worker",
    description: null,
    thumbnailUrl: null,
    failureMessage: null,
    createdAt: "2026-11-14T20:00:00.000Z",
    tags: [{ id: "t8", name: "reference", source: "user" }],
  },
];
