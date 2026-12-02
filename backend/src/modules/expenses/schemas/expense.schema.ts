import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { HydratedDocument, Types } from "mongoose";
import mongoose from "mongoose";

import { Category } from "@/modules/categories/schemas/category.schema.js";

@Schema({ timestamps: true })
export class Expense {
  // In the currency's minor units, so 1250 is EUR 12.50
  @Prop({ type: Number, required: true })
  amount!: number;

  @Prop({ type: String, required: true })
  currency!: string;

  // Stored as midnight UTC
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

  @Prop({ type: String, required: true })
  homeCurrency!: string;

  // amount converted to the home currency, in its minor units
  @Prop({ type: Number, required: true })
  homeAmount!: number;

  // Units of the home currency per one unit of currency, as published
  @Prop({ type: String, required: true })
  rate!: string;

  // Can be earlier than date, for weekends and holidays
  @Prop({ type: Date, required: true })
  rateDate!: Date;

  // Frankfurter was unreachable and an earlier saved rate stands in
  @Prop({ type: Boolean, required: true, default: false })
  provisional!: boolean;
}

export type ExpenseDocument = HydratedDocument<Expense>;

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
