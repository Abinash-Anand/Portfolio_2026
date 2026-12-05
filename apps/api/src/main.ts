import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { fileURLToPath } from "node:url";
import { AppModule } from "./app.module.ts";
import { loadConfig, type Config } from "./config.ts";
import { ProblemFilter } from "./common/problem.filter.ts";
import { createDataSource, migrate } from "./database/database.ts";
import { createEmail, type EmailPort } from "./mail/email.ts";

/** Builds the app (used by main and by tests). Migrations run before the app is created. */
/** `throttle: false` exists for tests only; there is no environment switch for it. */
export async function createApp(config: Config, options: { logger?: false; email?: EmailPort; throttle?: boolean } = {}) {
  const dataSource = createDataSource(config.databaseUrl);
  await dataSource.initialize();
  await migrate(dataSource);
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(config, dataSource, options.email ?? createEmail(config), options.throttle ?? true), { logger: options.logger ?? ["log", "warn", "error"], bodyParser: false });
  app.setGlobalPrefix("api");
  app.set("trust proxy", 1);           // one hop: the Vercel rewrite in production
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cookieParser());
  app.useBodyParser("json", { limit: "1mb" });
  app.useBodyParser("raw", { type: ["application/pdf", "image/webp"], limit: "5mb" });   // CV and image uploads (AssetsService checks them)
  app.useGlobalFilters(new ProblemFilter());
  app.enableShutdownHooks();
  const close = async () => { await app.close(); if (dataSource.isInitialized) await dataSource.destroy(); };
  return { app, dataSource, close };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const config = loadConfig();
  const { app } = await createApp(config);
  await app.listen(config.port);
  console.log(`portfolio-api listening on :${config.port} for ${config.publicSiteOrigin}`);
}
