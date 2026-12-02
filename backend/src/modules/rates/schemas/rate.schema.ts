import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";

// Fetched rates, kept so the same pair and day is never fetched twice
@Schema({ timestamps: true })
export class Rate {
  @Prop({ type: String, required: true })
  base!: string;

  @Prop({ type: String, required: true })
  quote!: string;

  // The requested day, stored as midnight UTC
  @Prop({ type: Date, required: true })
  date!: Date;

  // Units of quote per one unit of base, as published
  @Prop({ type: String, required: true })
  rate!: string;

  // Can be earlier than date, for weekends and holidays
  @Prop({ type: Date, required: true })
  rateDate!: Date;
}

export const RateSchema = SchemaFactory.createForClass(Rate);

RateSchema.index({ base: 1, quote: 1, date: 1 }, { unique: true });
