import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { HydratedDocument } from "mongoose";

// The ledger has one settings document, found by this key
export const SETTINGS_KEY = "ledger";

@Schema({ collection: "settings", timestamps: true })
export class Settings {
  @Prop({ type: String, required: true, unique: true })
  key!: string;

  // Unset until the user picks one
  @Prop({ type: String })
  homeCurrency?: string;
}

export type SettingsDocument = HydratedDocument<Settings>;

export const SettingsSchema = SchemaFactory.createForClass(Settings);
