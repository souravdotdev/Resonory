-- Every API key made before expiry and scope existed is revoked; Users make a new one.
DELETE FROM "api_keys";
