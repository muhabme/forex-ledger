import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";

import { RatesModule } from "@/modules/rates/rates.module.js";
import { SettingsModule } from "@/modules/settings/settings.module.js";
import { SubscriptionsController } from "@/modules/subscriptions/controllers/subscriptions.controller.js";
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
    RatesModule,
    SettingsModule,
  ],
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService],
})
export class SubscriptionsModule {}
