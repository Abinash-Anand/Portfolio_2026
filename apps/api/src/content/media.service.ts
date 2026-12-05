import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import { CONFIG } from "../common/tokens.ts";
import type { Config } from "../config.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import { presignUrl } from "./presign.ts";

// Video uploads go from the owner's browser straight to Cloudflare R2 (docs/redesign/MEDIA.md §3): the API only signs
// a short-lived PUT for one object of an exact type and size, named by its SHA-256, so it never handles the video.

const KINDS = {
  video: { contentType: "video/mp4", extension: "mp4", maxBytes: 200 * 1024 * 1024 },
  poster: { contentType: "image/webp", extension: "webp", maxBytes: 5 * 1024 * 1024 },
} as const;

export type UploadRequest = { kind: keyof typeof KINDS; size: number; sha256: string };

@Injectable()
export class MediaService {
  constructor(@Inject(CONFIG) private readonly config: Config) {}

  status() {
    return { video: this.config.media !== null };
  }

  sign(input: unknown, now = new Date()) {
    const media = this.config.media;
    if (!media) throw new ContractViolation("video storage is not set up: the R2 variables are missing on the API (see docs/redesign/MEDIA.md §5)", HttpStatus.CONFLICT);
    const request = input as Partial<UploadRequest> | null;
    const kind = request && typeof request.kind === "string" && request.kind in KINDS ? KINDS[request.kind as keyof typeof KINDS] : null;
    if (!kind) throw new ContractViolation("kind must be video or poster");
    if (typeof request!.size !== "number" || !Number.isSafeInteger(request!.size) || request!.size < 1) throw new ContractViolation("size must be a positive whole number of bytes");
    if (request!.size > kind.maxBytes) throw new ContractViolation(`the file is larger than ${kind.maxBytes / 1024 / 1024} MB`, HttpStatus.PAYLOAD_TOO_LARGE);
    if (typeof request!.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(request!.sha256)) throw new ContractViolation("sha256 must be a SHA-256 hex digest");
    const key = `${request!.kind}/${request!.sha256}.${kind.extension}`;
    const headers = { "content-type": kind.contentType, "content-length": String(request!.size) };
    const uploadUrl = presignUrl({
      method: "PUT", host: `${media.accountId}.r2.cloudflarestorage.com`, path: `/${media.bucket}/${key}`, region: "auto",
      accessKeyId: media.accessKeyId, secretAccessKey: media.secretAccessKey, date: now, expiresSeconds: 600, headers,
    });
    return { uploadUrl, headers: { "content-type": kind.contentType }, publicUrl: `${media.publicBase}/${key}` };
  }
}
