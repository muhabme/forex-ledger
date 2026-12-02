import type { ConfigType } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";

import { appConfig } from "@/config/app.config.js";

import { AppModule } from "./app.module.js";
import { configureApp } from "./bootstrap.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  // So the jobs can finish on docker stop
  app.enableShutdownHooks();

  const { port } = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);
  await app.listen(port);
}

await bootstrap();
