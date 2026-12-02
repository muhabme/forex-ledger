import { Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { ConfigModule } from "@nestjs/config";
import { MongooseModule } from "@nestjs/mongoose";
import { ScheduleModule } from "@nestjs/schedule";

import { appConfig } from "@/config/app.config.js";
import { databaseConfig } from "@/config/database.config.js";
import { validateEnv } from "@/config/env.validation.js";
import { ExistsRule } from "@/lib/rules/exists.rule.js";
import { CategoriesModule } from "@/modules/categories/categories.module.js";
import { CurrenciesModule } from "@/modules/currencies/currencies.module.js";
import { ExpensesModule } from "@/modules/expenses/expenses.module.js";
import { HealthCheckModule } from "@/modules/health-check/health-check.module.js";
import { SettingsModule } from "@/modules/settings/settings.module.js";
import { SubscriptionsModule } from "@/modules/subscriptions/subscriptions.module.js";
import { SummaryModule } from "@/modules/summary/summary.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig],
      validate: validateEnv,
    }),
    MongooseModule.forRootAsync({
      inject: [databaseConfig.KEY],
      useFactory: (database: ConfigType<typeof databaseConfig>) => ({
        uri: database.uri,
      }),
    }),
    ScheduleModule.forRoot(),
    HealthCheckModule,
    CategoriesModule,
    CurrenciesModule,
    ExpensesModule,
    SettingsModule,
    SubscriptionsModule,
    SummaryModule,
  ],
  providers: [ExistsRule],
})
export class AppModule {}
