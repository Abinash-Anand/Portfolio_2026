import { Body, Controller, Delete, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Put, Query, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { ContractViolation } from "../common/problem.filter.ts";
import { Admin, AdminGuard } from "../auth/session.ts";
import type { AdminSession } from "../auth/auth.service.ts";
import { PublishService } from "../publish/publish.service.ts";
import { AssetsService } from "./assets.service.ts";
import { MediaService } from "./media.service.ts";
import { DocumentsService } from "./documents.service.ts";
import { ContentService, isSectionKey, type SectionKey } from "./content.service.ts";

function version(header: string | undefined): number | null {
  if (header === undefined || header === "") return null;
  const value = Number(header.replace(/"/g, ""));
  if (!Number.isInteger(value) || value < 0) throw new ContractViolation("If-Match must be a version number");
  return value;
}
function sectionKey(key: string): SectionKey {
  if (!isSectionKey(key)) throw new ContractViolation(`unknown section ${key}`);
  return key;
}
function field(body: unknown, name: string): unknown {
  if (!body || typeof body !== "object" || !(name in body)) throw new ContractViolation(`${name} is required`);
  return (body as Record<string, unknown>)[name];
}

/** Dashboard API. Every route requires a session; writes also require same-origin + CSRF (AdminGuard). */
@Controller("admin")
@UseGuards(AdminGuard)
export class ContentController {
  constructor(private readonly content: ContentService, private readonly publishing: PublishService, private readonly files: AssetsService, private readonly documents: DocumentsService, private readonly media: MediaService) {}

  @Get("overview") overview() { return this.content.overview(); }
  @Get("preview") async preview() { return { ...(await this.content.preview()), presentation: await this.documents.compose("preview") }; }

  @Get("sections/:key") async getSection(@Param("key") key: string) { return { ...(await this.content.getSection(sectionKey(key))), agentNote: await this.content.agentNote("section", key) }; }
  @Put("sections/:key") saveSection(@Param("key") key: string, @Body() body: unknown, @Headers("if-match") ifMatch: string | undefined, @Admin() admin: AdminSession) {
    return this.content.saveSection(sectionKey(key), field(body, "content"), version(ifMatch), admin.userId);
  }
  @Delete("sections/:key/draft") discardSection(@Param("key") key: string, @Admin() admin: AdminSession) { return this.content.discardSectionDraft(sectionKey(key), admin.userId); }

  @Get("projects") projects() { return this.content.listProjects(); }
  @Post("projects") createProject(@Body() body: Record<string, unknown>, @Admin() admin: AdminSession) { return this.content.createProject(body ?? {}, admin.userId); }
  @Put("projects-order") reorder(@Body() body: unknown, @Admin() admin: AdminSession) { return this.content.reorderProjects(field(body, "slugs"), admin.userId); }
  @Get("projects/:slug") async project(@Param("slug") slug: string) { return { ...(await this.content.getProject(slug)), agentNote: await this.content.agentNote("project", slug) }; }
  @Put("projects/:slug/draft") saveProject(@Param("slug") slug: string, @Body() body: unknown, @Headers("if-match") ifMatch: string | undefined, @Admin() admin: AdminSession) {
    return this.content.saveProjectDraft(slug, field(body, "metadata"), version(ifMatch), admin.userId);
  }
  @Patch("projects/:slug") settings(@Param("slug") slug: string, @Body() body: Record<string, unknown>, @Admin() admin: AdminSession) { return this.content.updateProjectSettings(slug, body ?? {}, admin.userId); }
  @Delete("projects/:slug/draft") discardProject(@Param("slug") slug: string, @Admin() admin: AdminSession) { return this.content.discardProjectDraft(slug, admin.userId); }
  @Delete("projects/:slug") deleteProject(@Param("slug") slug: string, @Admin() admin: AdminSession) { return this.content.deleteProject(slug, admin.userId); }

  @Get("events") events() { return this.content.listEvents(); }
  @Post("events") createEvent(@Body() body: Record<string, unknown>, @Admin() admin: AdminSession) { return this.content.createEvent(body ?? {}, admin.userId); }
  @Get("events/:slug") async event(@Param("slug") slug: string) { return { ...(await this.content.getEvent(slug)), agentNote: await this.content.agentNote("event", slug) }; }
  @Put("events/:slug/draft") saveEvent(@Param("slug") slug: string, @Body() body: unknown, @Headers("if-match") ifMatch: string | undefined, @Admin() admin: AdminSession) {
    return this.content.saveEventDraft(slug, field(body, "content"), version(ifMatch), admin.userId);
  }
  @Delete("events/:slug/draft") discardEvent(@Param("slug") slug: string, @Admin() admin: AdminSession) { return this.content.discardEventDraft(slug, admin.userId); }
  @Delete("events/:slug") deleteEvent(@Param("slug") slug: string, @Admin() admin: AdminSession) { return this.content.deleteEvent(slug, admin.userId); }

  @Get("documents") documentList() { return this.documents.list(); }
  @Get("documents/:key") document(@Param("key") key: string) { return this.documents.get(key); }
  @Put("documents/:key") saveDocument(@Param("key") key: string, @Body() body: unknown, @Headers("if-match") ifMatch: string | undefined, @Admin() admin: AdminSession) {
    return this.documents.save(key, field(body, "content"), version(ifMatch), admin.userId);
  }
  @Delete("documents/:key/draft") discardDocument(@Param("key") key: string, @Admin() admin: AdminSession) { return this.documents.discard(key, admin.userId); }

  @Get("assets") assets() { return this.files.list(); }
  @Post("assets") upload(@Body() body: unknown, @Headers("x-filename") filename: string | undefined, @Admin() admin: AdminSession) { return this.files.upload(body, filename, admin.userId); }
  /** Whether video storage (R2) is configured, so the dashboard can offer or explain video upload. */
  @Get("media/status") mediaStatus() { return this.media.status(); }
  /** A short-lived signed URL to PUT one video or poster straight to R2 (the API never receives the file). */
  @Post("media/uploads") @HttpCode(200) mediaUpload(@Body() body: unknown) { return this.media.sign(body); }
  /** The file itself, for the dashboard (thumbnails, preview). Signed-in only, never cached. */
  @Get("assets/:id/file") async assetFile(@Param("id") id: string, @Res() response: Response) {
    const file = await this.files.bytes(id);
    if (!file) throw new ContractViolation("unknown file", HttpStatus.NOT_FOUND);
    response.setHeader("content-type", file.contentType);
    response.setHeader("cache-control", "private, no-store");
    response.setHeader("x-content-type-options", "nosniff");
    response.end(file.bytes);
  }
  @Delete("assets/:id") deleteAsset(@Param("id") id: string, @Admin() admin: AdminSession) { return this.files.remove(id, admin.userId); }

  /** Done reviewing an agent's draft (D2.2): its note and sources go; the draft itself stays until publish or discard. */
  @Delete("agent-notes/:entity/:key") reviewed(@Param("entity") entity: string, @Param("key") key: string, @Admin() admin: AdminSession) { return this.content.clearAgentNote(entity, key, admin.userId); }

  @Get("revisions") revisions(@Query("entity") entity?: string, @Query("key") key?: string) { return this.content.revisions(entity, key); }

  @Post("import") @HttpCode(200)
  import(@Body() body: unknown, @Query("replace") replace: string | undefined, @Admin() admin: AdminSession) { return this.content.importDocument(body, replace === "true", admin.userId); }
  @Get("export") export() { return this.content.exportDocument(); }

  @Post("publish") @HttpCode(200) publish(@Admin() admin: AdminSession) { return this.publishing.publish(admin.userId); }
  @Get("publish") publishes() { return this.publishing.recent(); }
  @Post("publish/redeploy") @HttpCode(200) redeploy() { return this.publishing.redeployLatest(); }
}
