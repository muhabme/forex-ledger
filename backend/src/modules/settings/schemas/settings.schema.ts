import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";

export const SETTINGS_KEY = "ledger";

@Schema({ collection: "settings", timestamps: true })
export class Settings {
  @Prop({ type: String, required: true, unique: true })
  key!: string;

  @Prop({ type: String })
  homeCurrency?: string;
}

export const SettingsSchema = SchemaFactory.createForClass(Settings);
