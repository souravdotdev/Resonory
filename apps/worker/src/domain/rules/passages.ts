/** The longest a passage may be, in characters. */
const PASSAGE_LENGTH = 2000;

/** About how much of a passage the next one repeats, so words either side of a cut are read together. */
const PASSAGE_OVERLAP = 200;

/**
 * How far back from where a passage must end (or the next should start) a better
 * place is looked for. Well under a passage less its overlap, so every passage
 * gets further into the Text than the one before.
 */
const REACH = 500;

/** The end of a sentence: with a space after it, or in scripts written without spaces, on its own. */
const SENTENCE_END = /[.!?…؟۔।]+["'”’»)\]]*(?=\s)|[。！？]+["'”’」』）]*/g;

const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" });

/**
 * An Item's Text split into the passages to embed, in order: each at most
 * `PASSAGE_LENGTH` characters and starting about `PASSAGE_OVERLAP` before the
 * last one ended. A passage ends at a paragraph, else a sentence, else a word,
 * whichever is found near its limit, and mid-word only when none is. It never
 * ends or starts inside an emoji. The same Text always gives the same passages;
 * a blank one has none.
 */
export function passagesOf(source: string): string[] {
  const text = source.trim();
  const characters = graphemes.segment(text);
  const passages: string[] = [];

  let start = 0;
  while (text.length - start > PASSAGE_LENGTH) {
    const limit = start + PASSAGE_LENGTH;
    const end =
      paragraphEnd(text, limit) ??
      sentenceEnd(text, limit) ??
      wordEnd(text, limit) ??
      characterStart(text, characters, limit);
    passages.push(text.slice(start, end).trim());

    const overlap = end - PASSAGE_OVERLAP;
    start = wordEnd(text, overlap) ?? characterStart(text, characters, overlap);
  }
  passages.push(text.slice(start).trim());
  return passages.filter(Boolean);
}

/** Where the last paragraph to end within reach of `limit` does. A Text keeps one blank line between them. */
function paragraphEnd(text: string, limit: number): number | undefined {
  return within(limit, text.lastIndexOf("\n\n", limit));
}

function sentenceEnd(text: string, limit: number): number | undefined {
  const from = limit - REACH;
  // One character more, to see whether a space follows a sentence ending right at the limit.
  const ends = [...text.slice(from, limit + 1).matchAll(SENTENCE_END)].map(
    (match) => from + match.index + match[0].length,
  );
  return ends.filter((end) => end <= limit).at(-1);
}

function wordEnd(text: string, limit: number): number | undefined {
  const spaces = [...text.slice(limit - REACH, limit + 1).matchAll(/\s/g)];
  const last = spaces.at(-1);
  return last && limit - REACH + last.index;
}

/**
 * `limit`, or the start of the character it would cut: what a reader sees as
 * one, such as an emoji joined from several. One too long to go back over is cut
 * between the code points it's made of.
 */
function characterStart(text: string, characters: Intl.Segments, limit: number): number {
  const start = within(limit, characters.containing(limit)?.index ?? limit);
  if (start !== undefined) return start;
  const cutsPair = /[\uD800-\uDBFF]/.test(text[limit - 1]!) && /[\uDC00-\uDFFF]/.test(text[limit]!);
  return cutsPair ? limit - 1 : limit;
}

/** The index, if it's within reach of `limit`. */
function within(limit: number, index: number): number | undefined {
  return index >= limit - REACH ? index : undefined;
}
