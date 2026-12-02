import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { HydratedDocument, Types } from "mongoose";
import mongoose from "mongoose";

import { Category } from "@/modules/categories/schemas/category.schema.js";
import { BillingCycle } from "@/modules/subscriptions/enums/billing-cycle.enum.js";

@Schema({ timestamps: true })
export class Subscription {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  // In the currency's minor units, like expense amounts
  @Prop({ type: Number, required: true })
  price!: number;

  @Prop({ type: String, required: true })
  currency!: string;

  @Prop({ type: String, required: true, enum: Object.values(BillingCycle) })
  billingCycle!: BillingCycle;

  // Stored as midnight UTC
  @Prop({ type: Date, required: true })
  nextBillingDate!: Date;

  // The category its charges are filed under
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Category.name,
    required: true,
  })
  category!: Types.ObjectId;
}

export type SubscriptionDocument = HydratedDocument<Subscription>;

export const SubscriptionSchema = SchemaFactory.createForClass(Subscription);
