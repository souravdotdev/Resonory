#!/bin/sh
# Creates the private Thumbnail bucket in the local SeaweedFS, once.
# Run by the one-shot `seaweedfs-init` Compose service after SeaweedFS is
# healthy. Safe to re-run: an existing bucket is left as it is.
set -eu

endpoint="${S3_ENDPOINT:-http://seaweedfs:8333}"
bucket="${S3_BUCKET:-thumbnails}"
sigv4="aws:amz:${S3_REGION:-us-east-1}:s3"
user="${S3_ACCESS_KEY_ID}:${S3_SECRET_ACCESS_KEY}"

status=$(curl -s -o /dev/null -w '%{http_code}' -I --aws-sigv4 "$sigv4" --user "$user" "$endpoint/$bucket")
case "$status" in
  200)
    echo "Bucket '$bucket' already exists"
    ;;
  404)
    curl -sSf -X PUT --aws-sigv4 "$sigv4" --user "$user" "$endpoint/$bucket" > /dev/null
    echo "Created bucket '$bucket'"
    ;;
  *)
    echo "Checking bucket '$bucket' failed with HTTP $status" >&2
    exit 1
    ;;
esac
