import type { OnApplicationBootstrap } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";

import { defaultCategory } from "@/modules/categories/enums/default-category.enum.js";
import type { CategoryDocument } from "@/modules/categories/schemas/category.schema.js";
import { Category } from "@/modules/categories/schemas/category.schema.js";

@Injectable()
export class CategoriesService implements OnApplicationBootstrap {
  constructor(
    @InjectModel(Category.name)
    private readonly categoryModel: Model<Category>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const categories = await this.categoryModel.countDocuments();
    const hasCategories = categories > 0;

    if (hasCategories) {
      return;
    }

    // Upserts rather than inserts: apps starting at the same time (e.g. parallel
    // test workers) may all see an empty collection, and must not collide.
    await this.categoryModel.bulkWrite(
      defaultCategory.asListOf("values").map((name) => ({
        updateOne: {
          filter: { name },
          update: { $setOnInsert: { name } },
          upsert: true,
        },
      })),
    );
  }

  async findAll(): Promise<CategoryDocument[]> {
    return this.categoryModel.find().sort({ name: 1 });
  }
}
