import { createHash } from "node:crypto";
import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import type { DataSource } from "typeorm";
import { DATA_SOURCE } from "../common/tokens.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import { rows } from "../database/database.ts";
import { MAX_ASSET_BYTES } from "../../../../src/schema/content.ts";
import { revision } from "./content.service.ts";

export type AssetRef = { id: string; filename: string; sha256: string; size: number };

/** "My CV (2026).PDF" → "my-cv-2026.pdf". */
export function safeFilename(name: string): string {
  const base = name.normalize("NFKD").replace(/\.pdf$/i, "").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[^a-z0-9]+|[-.]+$/g, "").slice(0, 80);
  return `${base || "file"}.pdf`;
}

/** Uploaded files (the CV). Only PDFs; the bytes must start with the PDF signature, whatever the name says. */
@Injectable()
export class AssetsService {
  constructor(@Inject(DATA_SOURCE) private readonly db: DataSource) {}

  async upload(bytes: unknown, filename: string | undefined, actorId: string): Promise<AssetRef> {
    if (!Buffer.isBuffer(bytes) || bytes.length === 0) throw new ContractViolation("send the PDF as the request body with Content-Type: application/pdf");
    if (bytes.length > MAX_ASSET_BYTES) throw new ContractViolation("the file is larger than 5 MB", HttpStatus.PAYLOAD_TOO_LARGE);
    if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") throw new ContractViolation("the file is not a PDF", HttpStatus.UNSUPPORTED_MEDIA_TYPE);
    const name = safeFilename(decodeURIComponent(filename ?? "cv.pdf"));
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const [created] = await rows<{ id: string }>(this.db, `insert into assets (filename, content_type, bytes, size, sha256) values ($1, 'application/pdf', $2, $3, $4) returning id`, [name, bytes, bytes.length, sha256]);
    const ref = { id: created!.id, filename: name, sha256, size: bytes.length };
    await revision(this.db, "asset", ref.id, "upload", null, ref, actorId);
    return ref;
  }

  async list(): Promise<(AssetRef & { createdAt: string })[]> {
    return (await rows(this.db, `select id, filename, sha256, size, created_at from assets order by created_at desc`))
      .map((row) => ({ id: row.id, filename: row.filename, sha256: row.sha256, size: row.size, createdAt: row.created_at }));
  }

  /** Refuses while draft or published content still links the file. */
  async remove(id: string, actorId: string): Promise<{ id: string; deleted: true }> {
    const [used] = await rows(this.db, `select 1 from site_sections where key = 'resume' and content->'asset'->>'id' = $1 limit 1`, [id]);
    if (used) throw new ContractViolation("the CV link still uses this file; change the CV first", HttpStatus.CONFLICT);
    const deleted = await rows(this.db, `delete from assets where id = $1 returning filename`, [id]);
    if (deleted.length === 0) throw new ContractViolation("unknown file", HttpStatus.NOT_FOUND);
    await revision(this.db, "asset", id, "delete", { filename: deleted[0].filename }, null, actorId);
    return { id, deleted: true };
  }

  async bytes(id: string): Promise<{ filename: string; bytes: Buffer } | null> {
    if (!/^[0-9a-f-]{36}$/.test(id)) return null;
    const [row] = await rows<{ filename: string; bytes: Buffer }>(this.db, `select filename, bytes from assets where id = $1`, [id]);
    return row ?? null;
  }
}
