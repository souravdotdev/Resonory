# One API key per User, expiring after a year, able only to create Items

A User holds at most one API key. It expires one year after it is created, can only create Items, and is revoked by deleting it. The API enforces all of this through its own key routes, as use cases behind a port ([ADR 0004](../../../adr/0004-layer-first-apps-with-use-case-classes-and-a-di-container.md)), and refuses the auth library's own key endpoints so the browser can't bypass it. Before this, a key never expired, "one key" was only a page convention, and a leaked key could do as much as a leaked Session, forever.

## Decisions

- **One key per User.** Creating a second while one exists is refused with a conflict, so a User revokes deliberately and never locks out a working extension by accident. A unique index on the key's User holds this even when two creates arrive at once.
- **Fixed one-year expiry, set by the server.** The client can't choose a lifetime. A year is long enough that the extension isn't a chore to reconnect, and short enough that a forgotten or lost key stops being a standing risk. The API key page shows the expiry date.
- **Scope is an allow-list.** A key carries the single permission to create Items, and the auth guard requires it when a key authenticated the request, and a route can only be opened to a key by naming that scope. A route that names none refuses every key, so new features are closed to keys by construction, not by anyone remembering. A deny-list would leave every new route open until someone remembered to close it. The auth library doesn't enforce a key's permissions when it resolves a Session from a key, so the guard has to be ours.
- **Revoke is a hard delete.** A revoked key is gone and can never work again. There is no audit trail of revoked keys.
- **One rate limiter.** The API's own limit on saving (per key, falling back to per IP) is the only one. The auth library's per-key limit (10 requests per key per day by default, shown to the User as a plain "unauthorized") is switched off, so a working extension isn't silently capped and the refusal for saving too fast says so.
- **Our own key routes.** The web app lists, creates and revokes the key through web-Session-only API routes. A Better Auth adapter creates keys on the server, which is the only way to set server-only fields such as permissions and expiry.
- **Distinct failures.** A revoked or unknown key and an expired key are reported with different 401 codes (an expired key only on the first request after expiry; see Consequences), so the extension can tell the User to make a new key in Settings instead of showing a generic error.
- **Existing keys are revoked once.** A one-off migration deletes every key made before this change, since none of them has an expiry or a scope. Users make a new one.

## Considered Options

- **Soft revoke** (mark a key revoked and keep the row): gives an audit trail and distinguishes "revoked" from "never existed", but nothing needs either yet, and it leaves a dead secret hash in the table. Revisit when there is an audit use case.
- **Several named keys per User**: lets each device have its own key and be revoked alone. It widens the number of live secrets and needs naming and management UI. One extension is the only client today.
- **A deny-list only** (keep refusing keys on the routes we remember): the existing way, and it fails open. A route added later is reachable by a key until someone notices.
- **Rules in the auth plugin's hooks only**: puts one-key, expiry and scope inside the library's configuration. They couldn't be tested without it, would be tied to it, and the browser could still call its endpoints with its own options.
- **Two rate limiters** (the library's per key plus ours): two numbers to reason about, two error shapes, and the library's hidden default fails with a message that blames the key.

## Consequences

- **Revoking keys when a User is soft-deleted is deferred.** A soft-deleted User is already refused with a valid key, because sign-in and session lookup reject deleted Users ([soft-delete ADR](./0001-soft-delete-users-with-30-day-restore.md)). Deleting the keys too belongs to the delete-account use case, which doesn't exist yet. When it ships, User deletion deletes the key, and a User restore then needs a new one.
- The auth library deletes an expired key on the first request that carries it: that request gets `api_key_expired`, every later one `api_key_invalid`, and the User's slot is free again, so the Settings page then shows no key. Until such a request arrives, an expired key still holds the slot and the page shows it as expired, offering Revoke, not Create. We accept this rather than patch the library: the extension's first failure after expiry says to make a new key, and a later one still says the key no longer works.
- The behaviour the rules rely on (expiry, no hidden cap, a stored permission) comes from the auth library, so it is proven against the real library and a real database, and a library upgrade that changes it fails a test.
