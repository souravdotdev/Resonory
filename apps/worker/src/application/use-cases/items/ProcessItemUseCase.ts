import { inject, injectable, optional } from "inversify";
import type { ProcessItemResult } from "@/application/dto/items/ProcessItemResult";
import { WORKER_TOKENS } from "@/di/tokens";
import {
  type Item,
  type ItemMetadata,
  type ItemRef,
  type ItemPreview,
  type ItemType,
  NO_METADATA,
  type ReadyItem,
} from "@/domain/entities/Item";
import type { PageHead } from "@/domain/entities/PageHead";
import type { IImageFetcher } from "@/domain/providers/IImageFetcher";
import type { IOEmbedProvider, OEmbed } from "@/domain/providers/IOEmbedProvider";
import type { IPageHeadParser } from "@/domain/providers/IPageHeadParser";
import type { IQueueProvider } from "@/domain/providers/IQueueProvider";
import type { ITextExtractor } from "@/domain/providers/ITextExtractor";
import type { IThumbnailResizer } from "@/domain/providers/IThumbnailResizer";
import type { IThumbnailStore } from "@/domain/providers/IThumbnailStore";
import type { FetchedPage, IUrlFetcher } from "@/domain/providers/IUrlFetcher";
import type { IItemRepository } from "@/domain/repositories/IItemRepository";
import { itemTypeFromJsonLd } from "@/domain/rules/itemTypeFromJsonLd";
import { itemTypeFromOpenGraph } from "@/domain/rules/itemTypeFromOpenGraph";
import { itemTypeFromResponse } from "@/domain/rules/itemTypeFromResponse";
import { itemTypeFromTwitterCard } from "@/domain/rules/itemTypeFromTwitterCard";
import { itemText } from "@/domain/rules/itemText";
import { itemTypeFromUrl } from "@/domain/rules/itemTypeFromUrl";
import {
  itemTypeFromOEmbed,
  type KnownOEmbedProvider,
  knownOEmbedRequestFor,
  type OEmbedRequest,
  oEmbedRequestFor,
} from "@/domain/rules/oEmbed";
import {
  documentMetadata,
  openGraphMetadata,
  pickMetadata,
  twitterCardMetadata,
} from "@/domain/rules/pageMetadata";
import { type ThumbnailOffers, thumbnailCandidates } from "@/domain/rules/thumbnailCandidates";
import { thumbnailKeyOf } from "@/domain/rules/thumbnailKey";

/**
 * Runs an Item's Processing: fetches its Source URL once (guarded), asks at
 * most one oEmbed endpoint about it, keeps a Thumbnail when there is a
 * picture to keep, and marks it Ready with the Item type, the page's title
 * and description, and the Thumbnail key, each decided by the precedence
 * below, all in one update.
 *
 * Every Item is fetched, even one a URL rule already types, for its title,
 * unless its job carries captured content: then that page is read instead.
 * Each save runs in full from its own page (the captured page, otherwise the
 * fetched one): nothing is looked up or remembered per URL, so nothing one
 * User's save read is ever reused for another User's Item (Items ADR 0003).
 *
 * When the fetch fails or is refused, an Item a rule typed still becomes
 * Ready, titled by its known oEmbed provider if it has one (X, YouTube …),
 * and keeps that provider's thumbnail as its Thumbnail when it offers one; an
 * untyped one's error propagates, so the job is retried and, out of attempts,
 * the Item ends Failed as a Link. An oEmbed call that fails or is refused
 * never fails Processing: the page's other signals decide. Nor does a
 * Thumbnail: a download that is refused or fails, an image that can't be
 * resized, or an upload that fails moves on to the next candidate image, and
 * with none left the Item is Ready without one.
 *
 * An Item with captured content also gets its Text: a video's captions when
 * the job carries them, otherwise the page's main content, extracted from the
 * captured HTML. It depends on nothing but what was captured (not the Item
 * type, not the oEmbed answer). A page with no main content, or one the
 * extractor fails on, has none; a job without captured content (the fetch
 * path, failed or not) has none either, even one that carries captions.
 * Missing Text never fails Processing.
 *
 * An Item that is already Ready is left alone: nothing is fetched or written
 * and no follow-up job is queued. A Processing or Failed Item runs as usual,
 * so a Failed Item that a late job finishes becomes Ready.
 *
 * An Item that's gone (Item deletion) is found so at the start, or by its
 * Ready write when it was deleted mid-run. Either way, the object at the job's
 * own Thumbnail key is deleted (this run's upload, or an earlier attempt's),
 * nothing is queued, and Processing ends as missing, which isn't retried.
 *
 * Once the Item is Ready, its AI tagging (`tag-item`) and its embedding
 * (`embed-item`) are queued as jobs of their own, on every path that reaches
 * Ready, so a slow or failing model never holds Ready up. A Failed Item retried
 * to Ready is queued again. The two are queued independently: one that can't be
 * queued doesn't stop the other, the Item stays Ready without its AI Tags or
 * Embeddings, and the error is handed back for the processor to log. Processing
 * never fails, nor is retried, over either.
 */
@injectable()
export class ProcessItemUseCase {
  constructor(
    @inject(WORKER_TOKENS.ItemRepository) private readonly items: IItemRepository,
    @inject(WORKER_TOKENS.UrlFetcher) private readonly fetcher: IUrlFetcher,
    @inject(WORKER_TOKENS.OEmbedProvider) private readonly oEmbeds: IOEmbedProvider,
    @inject(WORKER_TOKENS.ImageFetcher) private readonly images: IImageFetcher,
    @inject(WORKER_TOKENS.ThumbnailResizer) private readonly resizer: IThumbnailResizer,
    @inject(WORKER_TOKENS.PageHeadParser) private readonly pageParser: IPageHeadParser,
    @inject(WORKER_TOKENS.TextExtractor) private readonly textExtractor: ITextExtractor,
    @inject(WORKER_TOKENS.QueueProvider) private readonly queue: IQueueProvider,
    // Unbound without the S3 bucket configured: then no image is fetched.
    @inject(WORKER_TOKENS.ThumbnailStore)
    @optional()
    private readonly thumbnails: IThumbnailStore | null = null,
  ) {}

  async execute(ref: ItemRef): Promise<ProcessItemResult> {
    const item = await this.items.findById(ref);
    if (!item) return this.endAsDeleted(ref);
    // A job that runs again for a finished Item (a re-run after a stall) has nothing left to do.
    if (item.status === "ready") return { outcome: "already_ready" };

    const typeFromSourceUrl = itemTypeFromUrl(item.sourceUrl);
    const text = this.textOf(ref, item.sourceUrl);
    let page: FetchedPage;
    if (ref.html !== undefined) {
      // Already-rendered content (issue #143/#145): build the page
      // representation directly from it, the same shape a successful fetch
      // would have produced, and never call the network fetcher for this job.
      page = this.pageFromContent(item.sourceUrl, ref.html);
    } else {
      try {
        page = await this.fetcher.fetchPage(item.sourceUrl);
      } catch (error) {
        if (typeFromSourceUrl === null) throw error;
        // A known provider still describes a post its site wouldn't serve.
        const answer = await this.ask(knownOEmbedRequestFor(item.sourceUrl));
        return this.ready(
          ref,
          {
            type: typeFromSourceUrl,
            metadata: metadataOf(null, answer),
            thumbnailKey: await this.keepThumbnail(item, {
              finalUrl: item.sourceUrl,
              isImage: false,
              head: null,
              oEmbedThumbnailUrl: answer?.oEmbed.thumbnailUrl ?? null,
            }),
          },
          text,
        );
      }
    }

    const head = page.kind === "html" ? page.head : null;
    // A file says nothing oEmbed could add; an unsuccessful answer may still be a known provider's.
    const request = page.kind === "file" ? null : oEmbedRequestFor(page.finalUrl, head);
    const answer = await this.ask(request);
    const type = itemTypeOf(typeFromSourceUrl, page, answer);
    const isImage = type === "image" && page.kind === "file";
    const preview: ItemPreview = {
      type,
      metadata: metadataOf(head, answer),
      thumbnailKey: await this.keepThumbnail(item, {
        finalUrl: page.finalUrl,
        isImage,
        head,
        oEmbedThumbnailUrl: answer?.oEmbed.thumbnailUrl ?? null,
      }),
    };
    return this.ready(ref, preview, text);
  }

  /**
   * The page representation for already-rendered content supplied on the
   * job (issue #143/#145), equivalent in shape to a successful fetch's
   * `HtmlPage`: the Source URL as its final URL (there was no fetch, so no
   * redirect to follow), a declared `text/html` Content-Type, and a head
   * parsed from the supplied HTML the same way a fetched page's is.
   */
  private pageFromContent(sourceUrl: string, html: string): FetchedPage {
    return {
      kind: "html",
      finalUrl: sourceUrl,
      contentType: "text/html",
      head: this.pageParser.parseHead(html, sourceUrl),
    };
  }

  /**
   * This Item's Text, from what its User's browser captured: none for a job
   * without captured content, even one carrying captions (the fetch path,
   * failed or not, writes no Text).
   */
  private textOf({ html, captions }: ItemRef, sourceUrl: string): TextOutcome {
    if (html === undefined) return { text: null };
    const outcome: TextOutcome = { text: null };
    outcome.text = itemText({
      captions,
      pageText: () => {
        const start = performance.now();
        try {
          return this.textExtractor.extractText(html, sourceUrl);
        } catch (error) {
          // No page text, but the error is handed back so the processor logs it.
          outcome.textError = error;
          return null;
        } finally {
          // Extraction runs synchronously and holds the worker up, so how long it took is logged too.
          outcome.textMs = Math.round(performance.now() - start);
        }
      },
    });
    return outcome;
  }

  /**
   * Keeps the first candidate image (thumbnailCandidates) that downloads,
   * resizes and uploads as the Item's card Thumbnail, at the Item's own key
   * (thumbnailKeyOf), and returns that key. The key comes from the loaded
   * row, not the job, so its folder is always the row's real owner's. The upload overwrites only this
   * Item's object, left by an earlier run of the same Item. Any failure moves
   * on to the next candidate; null when none is kept, or when there is no
   * Thumbnail store (then nothing is downloaded at all).
   */
  private async keepThumbnail(item: Item, offers: ThumbnailOffers): Promise<string | null> {
    if (!this.thumbnails) return null;
    const key = thumbnailKeyOf({ userId: item.userId, itemId: item.id });
    for (const url of thumbnailCandidates(offers)) {
      try {
        const image = await this.images.fetchImage(url);
        await this.thumbnails.put(key, await this.resizer.toCardThumbnail(image));
        return key;
      } catch {
        // Refused, failed, undecodable or not uploaded: try the next candidate.
      }
    }
    return null;
  }

  /** What the oEmbed endpoint says, or null when there is none to ask or the call fails or is refused. */
  private async ask(request: OEmbedRequest | null): Promise<OEmbedAnswer | null> {
    if (!request) return null;
    try {
      return {
        oEmbed: await this.oEmbeds.fetchOEmbed(request.endpointUrl),
        provider: request.provider,
      };
    } catch {
      return null;
    }
  }

  /**
   * Marks the Item Ready with its preview plus its own Text, in one
   * update, then queues its AI tagging and its embedding.
   */
  private async ready(
    ref: ItemRef,
    preview: ItemPreview,
    { text, ...extraction }: TextOutcome,
  ): Promise<ProcessItemResult> {
    const ready: ReadyItem = { ...preview, text };
    if (!(await this.items.markReady(ref, ready))) return this.endAsDeleted(ref);
    const followUps = await this.queueFollowUps(ref);
    return { outcome: "ready", ...ready, ...extraction, ...followUps };
  }

  /**
   * Ends Processing for an Item that's gone, found so at the start or by its
   * Ready write: deletes the object at the job's own Thumbnail key, which this
   * run or an earlier attempt may have uploaded after the API deleted the
   * Item's object. Deleting a missing object is a no-op.
   *
   * The key comes from the job's ref, never the loaded row. It's safe because
   * that ref has no row and Item ids are unique, so no live Item owns
   * `{userId}/{itemId}.webp`. A payload naming the wrong User would point into
   * that User's folder, where the Item has no object, so the real owner's
   * Thumbnail is never touched.
   *
   * A failed delete is handed back with its key for the processor to log,
   * never thrown, so the job still ends as missing and isn't retried.
   */
  private async endAsDeleted(ref: ItemRef): Promise<ProcessItemResult> {
    if (!this.thumbnails) return { outcome: "missing" };
    const thumbnailKey = thumbnailKeyOf(ref);
    try {
      await this.thumbnails.delete(thumbnailKey);
      return { outcome: "missing" };
    } catch (error) {
      return { outcome: "missing", orphanedThumbnail: { key: thumbnailKey, error } };
    }
  }

  /**
   * Queues the Item's AI tagging and its embedding, each with only its ids and
   * whatever becomes of the other. A failure is handed back, never thrown.
   */
  private async queueFollowUps({
    itemId,
    userId,
  }: ItemRef): Promise<{ tagQueueError?: unknown; embedQueueError?: unknown }> {
    const [tagging, embedding] = await Promise.allSettled([
      this.queue.enqueueTagItem({ itemId, userId }),
      this.queue.enqueueEmbedItem({ itemId, userId }),
    ]);
    return {
      ...(tagging.status === "rejected" && { tagQueueError: tagging.reason }),
      ...(embedding.status === "rejected" && { embedQueueError: embedding.reason }),
    };
  }
}

/**
 * The Item type precedence, the first signal that answers wins:
 * 1. the URL rules on the final URL (after any redirect), then on the
 *    Source URL as pasted — where a link actually leads outranks the
 *    address that was pasted, so a shortened link is never typed by its
 *    shortening service's own domain;
 * 2. a file's Content-Type, then its magic bytes;
 * 3. the page's declarations: oEmbed, then JSON-LD, then Open Graph, then
 *    Twitter Card (an unsuccessful answer has only oEmbed);
 * 4. Link.
 * The Source URL itself is never changed: it stays as pasted.
 */
function itemTypeOf(
  typeFromSourceUrl: ItemType | null,
  page: FetchedPage,
  answer: OEmbedAnswer | null,
): ItemType {
  const fromUrl = itemTypeFromUrl(page.finalUrl) ?? typeFromSourceUrl;
  if (fromUrl) return fromUrl;
  const fromOEmbed = answer && itemTypeFromOEmbed(answer.oEmbed, answer.provider);
  switch (page.kind) {
    case "file":
      return itemTypeFromResponse(page) ?? "link";
    case "html":
      return (
        fromOEmbed ??
        itemTypeFromJsonLd(page.head) ??
        itemTypeFromOpenGraph(page.head) ??
        itemTypeFromTwitterCard(page.head) ??
        "link"
      );
    case "unsuccessful":
      return fromOEmbed ?? "link";
  }
}

/**
 * The title and description precedence, field by field: oEmbed (a title
 * only), then Open Graph, then Twitter Card, then the page's `<title>` and
 * meta description. Without an HTML head or an oEmbed answer there are none.
 */
function metadataOf(head: PageHead | null, answer: OEmbedAnswer | null): ItemMetadata {
  const sources: ItemMetadata[] = [];
  if (answer) sources.push({ title: answer.oEmbed.title, description: null });
  if (head)
    sources.push(openGraphMetadata(head), twitterCardMetadata(head), documentMetadata(head));
  return sources.length === 0 ? NO_METADATA : pickMetadata(sources);
}

/** An Item's Text, plus the extractor's error when it threw (`textError` is absent otherwise). */
interface TextOutcome {
  text: string | null;
  textError?: unknown;
  textMs?: number;
}

/** An oEmbed answer and the known provider it came from, if any. */
interface OEmbedAnswer {
  oEmbed: OEmbed;
  provider: KnownOEmbedProvider | null;
}
