import { createHash, createHmac } from "node:crypto";

// AWS Signature Version 4, query-string ("presigned URL") form, as used by S3 and Cloudflare R2. Written out instead of
// pulling in an SDK: the API only ever signs one kind of request (a PUT of a known size and type, valid for minutes).
// Reference: https://docs.aws.amazon.com/AmazonS3/latest/API/sigv4-query-string-auth.html

const hmac = (key: Buffer | string, data: string) => createHmac("sha256", key).update(data).digest();
const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");
/** RFC 3986 encoding as SigV4 requires (keeps `-_.~`, encodes everything else). */
const encode = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

export type PresignInput = {
  readonly method: "GET" | "PUT";
  readonly host: string;
  /** The object path, starting with "/", not yet encoded (e.g. "/bucket/video/abc.mp4"). */
  readonly path: string;
  readonly region: string;
  readonly service?: string;
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  readonly date: Date;
  readonly expiresSeconds: number;
  /** Extra headers the request must carry with these exact values (lower-case names); `host` is always signed. */
  readonly headers?: Readonly<Record<string, string>>;
};

export function presignUrl(input: PresignInput): string {
  const service = input.service ?? "s3";
  const stamp = input.date.toISOString().replace(/[-:]|\.\d{3}/g, "");   // 20130524T000000Z
  const day = stamp.slice(0, 8);
  const scope = `${day}/${input.region}/${service}/aws4_request`;
  const headers: Record<string, string> = { host: input.host, ...input.headers };
  const signedHeaders = Object.keys(headers).sort().join(";");
  const query: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${input.accessKeyId}/${scope}`,
    "X-Amz-Date": stamp,
    "X-Amz-Expires": String(input.expiresSeconds),
    "X-Amz-SignedHeaders": signedHeaders,
  };
  const canonicalQuery = Object.keys(query).sort().map((key) => `${encode(key)}=${encode(query[key]!)}`).join("&");
  const canonicalPath = input.path.split("/").map(encode).join("/");
  const canonicalHeaders = Object.keys(headers).sort().map((key) => `${key}:${headers[key]!.trim()}\n`).join("");
  const canonicalRequest = [input.method, canonicalPath, canonicalQuery, canonicalHeaders, signedHeaders, "UNSIGNED-PAYLOAD"].join("\n");
  const stringToSign = ["AWS4-HMAC-SHA256", stamp, scope, sha256(canonicalRequest)].join("\n");
  const key = hmac(hmac(hmac(hmac(`AWS4${input.secretAccessKey}`, day), input.region), service), "aws4_request");
  const signature = createHmac("sha256", key).update(stringToSign).digest("hex");
  return `https://${input.host}${canonicalPath}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}
