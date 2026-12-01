import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { HydratedDocument, Types } from "mongoose";
import mongoose from "mongoose";

import { Category } from "@/modules/categories/schemas/category.schema.js";

@Schema({ timestamps: true })
export class Expense {
  /** In the currency's minor units, e.g. 1250 for EUR 12.50. */
  @Prop({ type: Number, required: true })
  amount!: number;

  /** ISO 4217 code, e.g. "EUR". */
  @Prop({ type: String, required: true })
  currency!: string;

  /** The calendar day of the expense, stored as midnight UTC. */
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
}

export type ExpenseDocument = HydratedDocument<Expense>;

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
