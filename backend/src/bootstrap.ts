import type { INestApplication } from "@nestjs/common";
import { ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

const API_PREFIX = "api";

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(
    // whitelist drops properties the request class doesn't declare
    new ValidationPipe({ transform: true, whitelist: true }),
  );

  const config = new DocumentBuilder()
    .setTitle("ForexLedger API")
    .setDescription(
      "A single-user ledger for expenses in any currency. Amounts are integers in the currency's minor units, so EUR 12.50 is 1250.",
    )
    .build();

  SwaggerModule.setup(`${API_PREFIX}/docs`, app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
