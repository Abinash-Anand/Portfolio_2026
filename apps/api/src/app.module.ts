import { Module, type DynamicModule } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import type { DataSource } from "typeorm";
import type { Config } from "./config.ts";
import { CONFIG, DATA_SOURCE } from "./common/tokens.ts";
import { HealthController } from "./health/health.controller.ts";

@Module({})
export class AppModule {
  static register(config: Config, dataSource: DataSource): DynamicModule {
    return {
      module: AppModule,
      // Default limit for every route; stricter per-route limits are set with @Throttle where needed.
      imports: [ThrottlerModule.forRoot([{ name: "default", ttl: 60_000, limit: 120 }])],
      controllers: [HealthController],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: DATA_SOURCE, useValue: dataSource },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
      ],
    };
  }
}
