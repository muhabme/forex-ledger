import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { HydratedDocument } from "mongoose";

// strength 2 makes it case-insensitive
export const CATEGORY_NAME_COLLATION = { locale: "en", strength: 2 };

@Schema({ timestamps: true })
export class Category {
  @Prop({ type: String, required: true, trim: true })
  name!: string;
}

export type CategoryDocument = HydratedDocument<Category>;

export const CategorySchema = SchemaFactory.createForClass(Category);

CategorySchema.index(
  { name: 1 },
  {
    unique: true,
    collation: CATEGORY_NAME_COLLATION,
    name: "name_unique_ignoring_case",
  },
);
