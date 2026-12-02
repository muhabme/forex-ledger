import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";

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
  ],
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService],
})
export class SubscriptionsModule {}
