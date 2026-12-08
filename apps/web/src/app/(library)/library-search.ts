import type { ItemCard } from "@resonory/shared/schemas/items";

/** The words of a query: split on whitespace, lowercased. An empty or all-space query has none. */
export function queryWords(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/** Second-level labels that belong to a country ending, as in `bbc.co.uk`. */
const ENDING_LABELS = new Set(["ac", "co", "com", "edu", "gov", "net", "org"]);

/** A domain without its ending (`.com`, `.co.uk`). An IP address or a single label is left whole. */
function withoutEnding(host: string): string {
  const labels = host.split(".");
  if (labels.length < 2 || /^[\d.]+$/.test(host)) return host;
  const ending = labels.pop()!;
  if (ending.length === 2 && labels.length > 1 && ENDING_LABELS.has(labels.at(-1)!)) labels.pop();
  return labels.join(".");
}

function decoded(text: string): string {
  try {
    return decodeURI(text);
  } catch {
    return text;
  }
}

/**
 * The two readings of a Source URL. `words` is what any query word can match: the domain without `www.`
 * and its ending, and the path. The scheme, ending and query string are left out, or "http" and "com"
 * would match nearly every Item. `full` keeps the ending and query string, for a typed or pasted address.
 */
function address(sourceUrl: string): { words: string; full: string } {
  try {
    const url = new URL(sourceUrl);
    const host = url.hostname.replace(/^www\./, "");
    const path = decoded(url.pathname);
    return { words: withoutEnding(host) + path, full: host + path + decoded(url.search) };
  } catch {
    return { words: sourceUrl, full: sourceUrl };
  }
}

/**
 * What a search looks in for one Item, lowercased: its title, description, address and Tags. Each Tag
 * is there twice, as its Tag name and as the words in it (hyphens read as spaces), so "machine learning"
 * finds `machine-learning`.
 */
function searchableText(item: ItemCard, addressWords: string): string {
  const tags = item.tags.flatMap((tag) => [tag.name, tag.name.replaceAll("-", " ")]);
  return [item.title, item.description, addressWords, ...tags]
    .filter(Boolean)
    .join("\n")
    .toLowerCase();
}

/**
 * Whether a query word with a dot, read as an address without its scheme or `www.`, is in the whole address.
 * A word that is only a scheme or `www.` leaves nothing to look for, and matches nothing.
 */
function matchesAddress(word: string, fullAddress: string): boolean {
  if (!word.includes(".")) return false;
  const rest = word.replace(/^(https?:\/\/)?(www\.)?/, "");
  return rest !== "" && fullAddress.includes(rest);
}

/**
 * Whether every word of the query appears in the Item (case-insensitive substring). A word with a dot is
 * also read as an address. An empty query matches everything.
 */
export function matchesQuery(item: ItemCard, query: string): boolean {
  const words = queryWords(query);
  if (words.length === 0) return true;
  const { words: addressWords, full } = address(item.sourceUrl);
  const text = searchableText(item, addressWords);
  const fullAddress = full.toLowerCase();
  return words.every((word) => text.includes(word) || matchesAddress(word, fullAddress));
}

/** The Items a query matches, in their order. The one list the Library shows and (later) the Tag rail counts from. */
export function itemsMatching(items: ItemCard[], query: string): ItemCard[] {
  return queryWords(query).length === 0 ? items : items.filter((item) => matchesQuery(item, query));
}
