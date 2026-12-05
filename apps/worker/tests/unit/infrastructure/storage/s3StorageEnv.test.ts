import { describe, expect, it } from "vitest";
import { s3StorageEnv } from "@/infrastructure/storage/s3StorageEnv";

// The four settings with no default: the bucket's address, keys and name.
const REQUIRED = {
  S3_ENDPOINT: "http://localhost:8334",
  S3_ACCESS_KEY_ID: "resonory-dev",
  S3_SECRET_ACCESS_KEY: "resonory-dev-secret",
  S3_BUCKET: "thumbnails",
};

describe("s3StorageEnv", () => {
  it("gives no storage when every setting is unset", () => {
    expect(s3StorageEnv({})).toBeNull();
  });

  it("gives no storage when every setting is empty", () => {
    expect(
      s3StorageEnv({
        S3_ENDPOINT: "",
        S3_REGION: "",
        S3_ACCESS_KEY_ID: "",
        S3_SECRET_ACCESS_KEY: "",
        S3_BUCKET: "",
        S3_FORCE_PATH_STYLE: "",
      }),
    ).toBeNull();
  });

  it("reads every setting", () => {
    expect(
      s3StorageEnv({
        ...REQUIRED,
        S3_ENDPOINT: "https://storage.railway.app",
        S3_REGION: "auto",
        S3_FORCE_PATH_STYLE: "true",
      }),
    ).toEqual({
      endpoint: "https://storage.railway.app",
      region: "auto",
      accessKeyId: "resonory-dev",
      secretAccessKey: "resonory-dev-secret",
      bucket: "thumbnails",
      forcePathStyle: true,
    });
  });

  it("defaults the region to us-east-1 and path-style addressing to off", () => {
    expect(s3StorageEnv(REQUIRED)).toMatchObject({ region: "us-east-1", forcePathStyle: false });
  });

  it("treats an empty region or path-style setting as unset", () => {
    expect(s3StorageEnv({ ...REQUIRED, S3_REGION: "", S3_FORCE_PATH_STYLE: "" })).toMatchObject({
      region: "us-east-1",
      forcePathStyle: false,
    });
  });

  it("reads path-style addressing turned off", () => {
    expect(s3StorageEnv({ ...REQUIRED, S3_FORCE_PATH_STYLE: "false" })).toMatchObject({
      forcePathStyle: false,
    });
  });

  // A typo or a missing variable must not quietly turn Thumbnails off.
  it.each(Object.keys(REQUIRED))("refuses to start when only %s is missing", (missing) => {
    expect(() => s3StorageEnv({ ...REQUIRED, [missing]: "" })).toThrow(missing);
  });

  it.each([
    ["S3_ENDPOINT", "http://localhost:8334"],
    ["S3_BUCKET", "thumbnails"],
    ["S3_REGION", "auto"],
    ["S3_FORCE_PATH_STYLE", "true"],
  ])("refuses to start when %s is the only setting", (name, value) => {
    expect(() => s3StorageEnv({ [name]: value })).toThrow("S3_ACCESS_KEY_ID");
  });

  it.each(["localhost:8334", "ftp://localhost:8334", "not a url"])(
    "refuses to start when S3_ENDPOINT is %s",
    (endpoint) => {
      expect(() => s3StorageEnv({ ...REQUIRED, S3_ENDPOINT: endpoint })).toThrow("S3_ENDPOINT");
    },
  );

  it.each(["yes", "1", "TRUE"])("refuses to start when S3_FORCE_PATH_STYLE is %s", (value) => {
    expect(() => s3StorageEnv({ ...REQUIRED, S3_FORCE_PATH_STYLE: value })).toThrow(
      "S3_FORCE_PATH_STYLE",
    );
  });
});
