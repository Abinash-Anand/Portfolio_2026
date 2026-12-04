import { Body, Controller, Delete, Get, Headers, HttpCode, Param, Patch, Post, Put, Query, UseGuards } from "@nestjs/common";
import { ContractViolation } from "../common/problem.filter.ts";
import { Admin, AdminGuard } from "../auth/session.ts";
import type { AdminSession } from "../auth/auth.service.ts";
import { PublishService } from "../publish/publish.service.ts";
import { AssetsService } from "./assets.service.ts";
import { ContentService, isSectionKey, type SectionKey } from "./content.service.ts";

function version(header: string | undefined): number | null {
  if (header === undefined || header === "") return null;
  const value = Number(header.replace(/"/g, ""));
  if (!Number.isInteger(value) || value < 0) throw new ContractViolation("If-Match must be a version number");
  return value;
}
function requiredVersion(header: string | undefined): number {
  if (header === undefined || header === "") throw new ContractViolation("If-Match is required for a document draft");
  return version(header)!;
}
function sectionKey(key: string): SectionKey {
  if (!isSectionKey(key)) throw new ContractViolation(`unknown section ${key}`);
  return key;
}
function pageDocumentKey(id: string): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new ContractViolation("page id must be lowercase words joined by hyphens");
  return `pages:${id}`;
}
function field(body: unknown, name: string): unknown {
  if (!body || typeof body !== "object" || !(name in body)) throw new ContractViolation(`${name} is required`);
  return (body as Record<string, unknown>)[name];
}

/** Dashboard API. Every route requires a session; writes also require same-origin + CSRF (AdminGuard). */
@Controller("admin")
@UseGuards(AdminGuard)
export class ContentController {
  constructor(private readonly content: ContentService, private readonly publishing: PublishService, private readonly files: AssetsService) {}

  @Get("overview") overview() { return this.content.overview(); }
  @Get("preview") preview() { return this.content.preview(); }

  @Get("documents/theme") getTheme() { return this.content.getDocument("theme"); }
  @Put("documents/theme") saveTheme(@Body() body: unknown, @Headers("if-match") ifMatch: string | undefined, @Admin() admin: AdminSession) {
    return this.content.saveDocument("theme", field(body, "content"), requiredVersion(ifMatch), admin.userId);
  }
  @Delete("documents/theme/draft") discardTheme(@Admin() admin: AdminSession) { return this.content.discardDocumentDraft("theme", admin.userId); }

  @Get("documents/site") getSite() { return this.content.getDocument("site"); }
  @Put("documents/site") saveSite(@Body() body: unknown, @Headers("if-match") ifMatch: string | undefined, @Admin() admin: AdminSession) {
    return this.content.saveDocument("site", field(body, "content"), requiredVersion(ifMatch), admin.userId);
  }
  @Delete("documents/site/draft") discardSite(@Admin() admin: AdminSession) { return this.content.discardDocumentDraft("site", admin.userId); }

  @Get("documents/pages/:id") getPage(@Param("id") id: string) { return this.content.getDocument(pageDocumentKey(id)); }
  @Put("documents/pages/:id") savePage(@Param("id") id: string, @Body() body: unknown, @Headers("if-match") ifMatch: string | undefined, @Admin() admin: AdminSession) {
    return this.content.saveDocument(pageDocumentKey(id), field(body, "content"), requiredVersion(ifMatch), admin.userId);
  }
  @Delete("documents/pages/:id/draft") discardPage(@Param("id") id: string, @Admin() admin: AdminSession) { return this.content.discardDocumentDraft(pageDocumentKey(id), admin.userId); }

  @Get("sections/:key") getSection(@Param("key") key: string) { return this.content.getSection(sectionKey(key)); }
  @Put("sections/:key") saveSection(@Param("key") key: string, @Body() body: unknown, @Headers("if-match") ifMatch: string | undefined, @Admin() admin: AdminSession) {
    return this.content.saveSection(sectionKey(key), field(body, "content"), version(ifMatch), admin.userId);
  }
  @Delete("sections/:key/draft") discardSection(@Param("key") key: string, @Admin() admin: AdminSession) { return this.content.discardSectionDraft(sectionKey(key), admin.userId); }

  @Get("projects") projects() { return this.content.listProjects(); }
  @Post("projects") createProject(@Body() body: Record<string, unknown>, @Admin() admin: AdminSession) { return this.content.createProject(body ?? {}, admin.userId); }
  @Put("projects-order") reorder(@Body() body: unknown, @Admin() admin: AdminSession) { return this.content.reorderProjects(field(body, "slugs"), admin.userId); }
  @Get("projects/:slug") project(@Param("slug") slug: string) { return this.content.getProject(slug); }
  @Put("projects/:slug/draft") saveProject(@Param("slug") slug: string, @Body() body: unknown, @Headers("if-match") ifMatch: string | undefined, @Admin() admin: AdminSession) {
    return this.content.saveProjectDraft(slug, field(body, "metadata"), version(ifMatch), admin.userId);
  }
  @Patch("projects/:slug") settings(@Param("slug") slug: string, @Body() body: Record<string, unknown>, @Admin() admin: AdminSession) { return this.content.updateProjectSettings(slug, body ?? {}, admin.userId); }
  @Delete("projects/:slug/draft") discardProject(@Param("slug") slug: string, @Admin() admin: AdminSession) { return this.content.discardProjectDraft(slug, admin.userId); }
  @Delete("projects/:slug") deleteProject(@Param("slug") slug: string, @Admin() admin: AdminSession) { return this.content.deleteProject(slug, admin.userId); }

  @Get("events") events() { return this.content.listEvents(); }
  @Post("events") createEvent(@Body() body: Record<string, unknown>, @Admin() admin: AdminSession) { return this.content.createEvent(body ?? {}, admin.userId); }
  @Get("events/:slug") event(@Param("slug") slug: string) { return this.content.getEvent(slug); }
  @Put("events/:slug/draft") saveEvent(@Param("slug") slug: string, @Body() body: unknown, @Headers("if-match") ifMatch: string | undefined, @Admin() admin: AdminSession) {
    return this.content.saveEventDraft(slug, field(body, "content"), version(ifMatch), admin.userId);
  }
  @Delete("events/:slug/draft") discardEvent(@Param("slug") slug: string, @Admin() admin: AdminSession) { return this.content.discardEventDraft(slug, admin.userId); }
  @Delete("events/:slug") deleteEvent(@Param("slug") slug: string, @Admin() admin: AdminSession) { return this.content.deleteEvent(slug, admin.userId); }

  @Get("assets") assets() { return this.files.list(); }
  @Post("assets") upload(@Body() body: unknown, @Headers("x-filename") filename: string | undefined, @Admin() admin: AdminSession) { return this.files.upload(body, filename, admin.userId); }
  @Delete("assets/:id") deleteAsset(@Param("id") id: string, @Admin() admin: AdminSession) { return this.files.remove(id, admin.userId); }

  @Get("revisions") revisions(@Query("entity") entity?: string, @Query("key") key?: string) { return this.content.revisions(entity, key); }

  @Post("import") @HttpCode(200)
  import(@Body() body: unknown, @Query("replace") replace: string | undefined, @Admin() admin: AdminSession) { return this.content.importDocument(body, replace === "true", admin.userId); }
  @Get("export") export() { return this.content.exportDocument(); }

  @Post("publish") @HttpCode(200) publish(@Admin() admin: AdminSession) { return this.publishing.publish(admin.userId); }
  @Get("publish") publishes() { return this.publishing.recent(); }
  @Post("publish/redeploy") @HttpCode(200) redeploy() { return this.publishing.redeployLatest(); }
}
