import type { INestApplication } from "@nestjs/common";
import { ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { useContainer } from "class-validator";

import { AppModule } from "@/app.module.js";
import { ExceptionFilter } from "@/lib/exceptions/exception.filter.js";
import { ValidationException } from "@/lib/exceptions/validation.exception.js";

export const API_PREFIX = "api";

// Shared by main.ts and the e2e tests, so both run the same setup
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX);
  // Nest creates the validation rules, so @Exists can reach the database
  useContainer(app.select(AppModule), { fallbackOnErrors: true });
  app.useGlobalPipes(
    // whitelist drops properties the request class doesn't declare
    new ValidationPipe({
      transform: true,
      whitelist: true,
      exceptionFactory: (errors) => new ValidationException(errors),
    }),
  );
  app.useGlobalFilters(new ExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle("ForexLedger API")
    .setDescription(
      "A single-user ledger for expenses and subscriptions in any currency. Amounts are integers in the currency's minor units, so EUR 12.50 is 1250.",
    )
    .build();

  SwaggerModule.setup(`${API_PREFIX}/docs`, app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
