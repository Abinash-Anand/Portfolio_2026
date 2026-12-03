import { Controller, Get, HttpException, Inject } from "@nestjs/common";
import type { DataSource } from "typeorm";
import { DATA_SOURCE } from "../common/tokens.ts";

@Controller("health")
export class HealthController {
  constructor(@Inject(DATA_SOURCE) private readonly db: DataSource) {}

  @Get()
  live() {
    return { status: "ok" };
  }

  @Get("ready")
  async ready() {
    try {
      await this.db.query("select 1");
      const pending = await this.db.showMigrations();
      if (pending) throw new Error("pending migrations");
      return { db: "up", migrations: "current" };
    } catch {
      throw new HttpException({ title: "Not ready", detail: "database unreachable or migrations pending" }, 503);
    }
  }
}
