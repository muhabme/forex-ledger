import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { HydratedDocument, Types } from "mongoose";
import mongoose from "mongoose";

import { Category } from "@/modules/categories/schemas/category.schema.js";
import { Subscription } from "@/modules/subscriptions/schemas/subscription.schema.js";

@Schema({ timestamps: true })
export class Expense {
  // Minor units
  @Prop({ type: Number, required: true })
  amount!: number;

  @Prop({ type: String, required: true })
  currency!: string;

  @Prop({ type: Date, required: true })
  date!: Date;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Category.name,
    required: true,
  })
  category!: Types.ObjectId;

  @Prop({ type: String })
  description?: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: Subscription.name })
  subscription?: Types.ObjectId;

  @Prop({ type: String, required: true })
  homeCurrency!: string;

  @Prop({ type: Number, required: true })
  homeAmount!: number;

  // Home currency units per one unit of currency
  @Prop({ type: String, required: true })
  rate!: string;

  // Can be earlier than date, for weekends and holidays
  @Prop({ type: Date, required: true })
  rateDate!: Date;

  // Fallback rate, Frankfurter was down
  @Prop({ type: Boolean, required: true, default: false })
  provisional!: boolean;
}

export type ExpenseDocument = HydratedDocument<Expense>;

export const ExpenseSchema = SchemaFactory.createForClass(Expense);

ExpenseSchema.index(
  { subscription: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: { subscription: { $exists: true } },
  },
);
