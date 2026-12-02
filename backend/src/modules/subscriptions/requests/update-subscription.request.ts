import { PartialType } from "@nestjs/swagger";

import { CreateSubscriptionRequest } from "@/modules/subscriptions/requests/create-subscription.request.js";

// Every field is required on a subscription, so null fails like any bad value
export class UpdateSubscriptionRequest extends PartialType(
  CreateSubscriptionRequest,
  { skipNullProperties: false },
) {}
