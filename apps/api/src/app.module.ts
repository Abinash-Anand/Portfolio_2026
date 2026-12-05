import { Module, type DynamicModule } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import type { DataSource } from "typeorm";
import type { Config } from "./config.ts";
import { CONFIG, DATA_SOURCE, EMAIL } from "./common/tokens.ts";
import type { EmailPort } from "./mail/email.ts";
import { AuthController } from "./auth/auth.controller.ts";
import { AuthService } from "./auth/auth.service.ts";
import { AdminGuard } from "./auth/session.ts";
import { ContentController } from "./content/content.controller.ts";
import { AssetsService } from "./content/assets.service.ts";
import { MediaService } from "./content/media.service.ts";
import { DocumentsService } from "./content/documents.service.ts";
import { ContentService } from "./content/content.service.ts";
import { PublicController } from "./publish/public.controller.ts";
import { PublishService } from "./publish/publish.service.ts";
import { HealthController } from "./health/health.controller.ts";
import { TokensController } from "./agent/tokens.controller.ts";
import { TokensService } from "./agent/tokens.service.ts";
import { McpController } from "./agent/mcp.controller.ts";
import { AgentDraftsService } from "./agent/agent-drafts.service.ts";

@Module({})
export class AppModule {
  static register(config: Config, dataSource: DataSource, email: EmailPort, throttle = true): DynamicModule {
    return {
      module: AppModule,
      // Default limit for every route; stricter per-route limits are set with @Throttle where needed.
      imports: [ThrottlerModule.forRoot({ throttlers: [{ name: "default", ttl: 60_000, limit: config.requestsPerMinute }], skipIf: () => !throttle })],
      controllers: [HealthController, AuthController, ContentController, PublicController, TokensController, McpController],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: DATA_SOURCE, useValue: dataSource },
        { provide: EMAIL, useValue: email },
        AuthService,
        AdminGuard,
        ContentService,
        AssetsService,
        MediaService,
        DocumentsService,
        PublishService,
        TokensService,
        AgentDraftsService,
        { provide: APP_GUARD, useClass: ThrottlerGuard },
      ],
    };
  }
}
