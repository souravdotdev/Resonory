# Thumbnails are kept in a private S3-compatible bucket

Supersedes the storage part of [ADR 0002](./0002-thumbnails-are-resized-by-the-worker-and-kept-in-private-supabase-storage.md); its other decisions stand.

Thumbnails live in a private S3-compatible bucket: a Railway Bucket in production, SeaweedFS from Docker Compose locally. The worker and the API reach it through plain S3 (the AWS SDK's client, configured by the `S3_*` settings, all or none), so the same code runs against any S3-compatible store and only configuration changes. Hosting is moving to Railway (#263), and Supabase's own Storage client couldn't talk to Railway's bucket, or to any local stand-in short of a whole local Supabase stack.

## Considered Options

- **Keep Supabase Storage**: no migration, but its client ties the code to Supabase, and local Thumbnails needed the hosted project or `supabase start`.
- **Cloudflare R2 behind the same S3 adapters**: equally workable, with a free tier and edge caching. Railway keeps the bucket next to the API and worker, on one bill. Signed links change every hour, so edge caching gains little. Switching later is configuration.
- **MinIO or RustFS as the local S3 server**: MinIO's community images and binaries were discontinued, and SeaweedFS is more mature than RustFS. Swapping the local server touches only Compose and env.

## Consequences

- The bucket is never created by the worker or the API. Compose creates `thumbnails` locally (the one-shot `seaweedfs-init`); in production it's created once by hand, and `S3_BUCKET` names it, so a provider-generated name works.
- The secret key can read and delete every Thumbnail, so it lives only on the server. The local dev keys work only against the local SeaweedFS and are checked in.
- Signing is local, per key, with no request to the bucket. Links are signed as of the start of the hour and last two hours, so `GET /items` returns the same link all hour and the browser caches the Thumbnail, while every link stays valid for at least an hour. Links point at `S3_PUBLIC_ENDPOINT` when set, else `S3_ENDPOINT`, so the browser loads Thumbnails straight from the bucket even when the API reaches it over a private address.
- The S3 clients send and check checksums only when an operation requires one (`WHEN_REQUIRED`): the AWS SDK's default CRC32 on every request isn't accepted by every S3-compatible store.
- Deleting a missing object counts as success, because S3 deletes are idempotent; both apps rely on that rather than checking first.
