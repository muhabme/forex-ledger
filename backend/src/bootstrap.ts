import type { INestApplication } from "@nestjs/common";

const API_PREFIX = "api";

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX);
}
