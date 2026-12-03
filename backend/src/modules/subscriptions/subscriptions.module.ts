import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";

import { ExpensesModule } from "@/modules/expenses/expenses.module.js";
import { RatesModule } from "@/modules/rates/rates.module.js";
import { SettingsModule } from "@/modules/settings/settings.module.js";
import { SubscriptionsController } from "@/modules/subscriptions/controllers/subscriptions.controller.js";
import { ChargeSubscriptionsJob } from "@/modules/subscriptions/jobs/charge-subscriptions.job.js";
import {
  Subscription,
  SubscriptionSchema,
} from "@/modules/subscriptions/schemas/subscription.schema.js";
import { SubscriptionsService } from "@/modules/subscriptions/services/subscriptions.service.js";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Subscription.name, schema: SubscriptionSchema },
    ]),
    ExpensesModule,
    RatesModule,
    SettingsModule,
  ],
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService, ChargeSubscriptionsJob],
})
export class SubscriptionsModule {}
