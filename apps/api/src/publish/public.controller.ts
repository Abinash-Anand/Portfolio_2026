import { Controller, Get, HttpStatus, Inject, Req, Res , Param} from "@nestjs/common";
import { AssetsService } from "../content/assets.service.ts";
import { mediaAssets } from "../../../../src/app/application/mediaAssets.ts";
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
  constructor(@Inject(CONFIG) private readonly config: Config, private readonly publish: PublishService, private readonly assets: AssetsService) {}

  /** The build downloads the published CV and images here; only files the latest publish shows are served. */
  @Get("assets/:id")
  @SkipThrottle()
  async asset(@Param("id") id: string, @Req() request: Request, @Res() response: Response) {
    const token = /^Bearer (.+)$/.exec(request.get("authorization") ?? "")?.[1];
    if (!token || !safeEqual(token, this.config.buildReadToken)) throw new ContractViolation("a valid build token is required", HttpStatus.UNAUTHORIZED);
    const latest = await this.publish.latestSnapshot();
    const document = (latest?.snapshot as any)?.document;
    const linked = document ? [document.resume?.asset?.id, ...mediaAssets(document).map((asset) => asset.id)] : [];
    const file = linked.includes(id) ? await this.assets.bytes(id) : null;
    if (!file) throw new ContractViolation("no published file with this id", HttpStatus.NOT_FOUND);
    response.setHeader("content-type", file.contentType);
    response.setHeader("cache-control", "no-store");
    response.end(file.bytes);
  }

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
