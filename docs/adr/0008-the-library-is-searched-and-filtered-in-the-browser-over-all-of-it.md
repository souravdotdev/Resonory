# The Library is searched and filtered by Tag in the browser, over all of it

> Amended by #328: this holds for word search and the Tag filter. Search by meaning runs on the server and adds to them; see [Search by meaning](#search-by-meaning).

The web Library's word search and its Tag filter run in the browser over the Items `GET /items` returns. That endpoint returns the User's whole Library with no query parameters (it rejects any), so the browser already holds every Item card, and matching a few words against titles, descriptions, Source URLs and Tags is instant and needs no round trip. The rail's counts are worked out the same way, from the Items the search leaves, so each number says how many Items a click would show.

## Search by meaning

Comparing what a User typed with what their Items are about needs the Items' Embeddings and the embedding model, which the browser has neither of. So the Library also asks the server, with [`POST /items/search`](../api.md#post-itemssearch):

- **Word search doesn't wait for it.** Word matches still appear on every keystroke. The server is asked once, 300 ms after the last change, and not for a query under 3 characters. A query over the API's 200 characters is asked about by its first 200.
- **It answers with Item ids only,** closest first. The Library puts the cards it already holds below the word matches, leaving out those that are word matches already and ids it doesn't hold. It adds the closest 20 of what's left, so distant Items never fill the grid. The server can't tell which Items are word matches, so it answers with up to 100.
- **The Tag filter and the counts stay in the browser,** over both kinds of result, so each number still says how many Items a click would show. The filter narrows those 20 rather than bringing in more distant Items for a Tag.
- **An answer is only ever for the query in the field.** A change to the query cancels the request in flight and drops the last answer.
- **It can fail without a word.** The User keeps the word matches and sees no error. Only an ended Session acts as it does elsewhere: it goes to sign-in.

## Considered Options

- **Server-side search and Tag filter now**: scales past a large Library, but needs query parameters, an index or full-text search, a request per keystroke and counts per Tag per search. That is a large API change for a Library that today is small, and it would slow the typing the Library is meant to feel instant for.
- **Filtering in the browser (chosen)**: no API change, results update as the User types, and the rail's counts follow the search for free.

## Consequences

- It holds only while the Library has no upper bound on what one request returns. #225 (no cap or pagination, and Thumbnail links re-signed on every load) is the follow-up: once the list is capped or paged, the browser no longer holds every Item, so word search and the Tag filter must move to the server in the same change (#289). Search by meaning relies on it too: it answers with ids, and the Library skips those it has no card for.
- Search covers only what an Item card carries: title, description, Source URL and Tags. From the Source URL it reads the domain and path, not the scheme, ending or query string, which would match nearly every Item. An Item's Text is only searched by meaning, on the server; searching it for words isn't built.
- The query and the filter live in the page's state, not in the address or storage, so a reload clears them.
