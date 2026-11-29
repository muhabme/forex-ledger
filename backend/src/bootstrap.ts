import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

const API_PREFIX = "api";

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX);

  const config = new DocumentBuilder().setTitle("ForexLedger API").build();

  SwaggerModule.setup(`${API_PREFIX}/docs`, app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
