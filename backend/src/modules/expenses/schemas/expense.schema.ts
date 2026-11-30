import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { HydratedDocument } from "mongoose";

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

  @Prop({ type: String })
  description?: string;
}

export type ExpenseDocument = HydratedDocument<Expense>;

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
