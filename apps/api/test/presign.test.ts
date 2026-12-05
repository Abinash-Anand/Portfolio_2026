import assert from "node:assert/strict";
import { test } from "node:test";
import { presignUrl } from "../src/content/presign.ts";

// The worked example from the AWS documentation ("Authenticating Requests: Using Query Parameters", GET object),
// which every SigV4 implementation must reproduce exactly.
test("presigned URLs match the AWS Signature V4 reference example", () => {
  const url = presignUrl({
    method: "GET", host: "examplebucket.s3.amazonaws.com", path: "/test.txt", region: "us-east-1",
    accessKeyId: "AKIAIOSFODNN7EXAMPLE", secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    date: new Date("2013-05-24T00:00:00Z"), expiresSeconds: 86400,
  });
  assert.equal(new URL(url).searchParams.get("X-Amz-Signature"), "aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404");
  assert.equal(new URL(url).searchParams.get("X-Amz-Credential"), "AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request");
});

test("a signed PUT binds its content type and length", () => {
  const sign = (length: string) => presignUrl({
    method: "PUT", host: "acct.r2.cloudflarestorage.com", path: "/portfolio/video/abc.mp4", region: "auto",
    accessKeyId: "key", secretAccessKey: "secret", date: new Date("2026-12-05T10:00:00Z"), expiresSeconds: 600,
    headers: { "content-type": "video/mp4", "content-length": length },
  });
  assert.equal(new URL(sign("100")).searchParams.get("X-Amz-SignedHeaders"), "content-length;content-type;host");
  assert.notEqual(new URL(sign("100")).searchParams.get("X-Amz-Signature"), new URL(sign("101")).searchParams.get("X-Amz-Signature"));
});
