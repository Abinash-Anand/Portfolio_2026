import { Body, Controller, Delete, Get, Param, Post, UseGuards } from "@nestjs/common";
import { Admin, AdminGuard } from "../auth/session.ts";
import type { AdminSession } from "../auth/auth.service.ts";
import { TokensService } from "./tokens.service.ts";

/** Account → Agent tokens. Only a signed-in owner manages tokens; a token can never manage tokens. */
@Controller("admin/agent-tokens")
@UseGuards(AdminGuard)
export class TokensController {
  constructor(private readonly tokens: TokensService) {}
  @Get() list(@Admin() admin: AdminSession) { return this.tokens.list(admin.userId); }
  @Post() create(@Body() body: Record<string, unknown>, @Admin() admin: AdminSession) { return this.tokens.create(admin.userId, body ?? {}); }
  @Delete(":id") revoke(@Param("id") id: string, @Admin() admin: AdminSession) { return this.tokens.revoke(admin.userId, id); }
}
