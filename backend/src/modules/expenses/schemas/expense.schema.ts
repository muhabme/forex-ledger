import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { HydratedDocument } from "mongoose";

@Schema({ timestamps: true })
export class Expense {
  // Minor units
  @Prop({ type: Number, required: true })
  amount!: number;

  @Prop({ type: String, required: true })
  currency!: string;

  @Prop({ type: Date, required: true })
  date!: Date;

  @Prop({ type: String })
  description?: string;
}

export type ExpenseDocument = HydratedDocument<Expense>;

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
