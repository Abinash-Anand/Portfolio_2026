import { Controller, Get, HttpStatus, Inject, Req, Res } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import type { Config } from "../config.ts";
import { CONFIG } from "../common/tokens.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import { safeEqual } from "../auth/crypto.ts";
import { PublishService } from "./publish.service.ts";

/** Read by the site build only (bearer token); serves published content, never drafts. */
@Controller("public")
export class PublicController {
  constructor(@Inject(CONFIG) private readonly config: Config, private readonly publish: PublishService) {}

  @Get("snapshot")
  @SkipThrottle()
  async snapshot(@Req() request: Request, @Res() response: Response) {
    const token = /^Bearer (.+)$/.exec(request.get("authorization") ?? "")?.[1];
    if (!token || !safeEqual(token, this.config.buildReadToken)) throw new ContractViolation("a valid build token is required", HttpStatus.UNAUTHORIZED);
    const latest = await this.publish.latestSnapshot();
    if (!latest) throw new ContractViolation("nothing has been published yet", HttpStatus.NOT_FOUND);
    const etag = `"${latest.hash}"`;
    response.setHeader("etag", etag);
    response.setHeader("cache-control", "no-store");
    if (request.get("if-none-match") === etag) { response.status(304).end(); return; }
    response.json(latest.snapshot);
  }
}
