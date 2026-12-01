import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { HydratedDocument, Types } from "mongoose";
import mongoose from "mongoose";

import { Category } from "@/modules/categories/schemas/category.schema.js";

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
}

export type ExpenseDocument = HydratedDocument<Expense>;

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
