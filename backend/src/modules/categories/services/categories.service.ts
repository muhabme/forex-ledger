import type { OnApplicationBootstrap } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";

import { DefaultCategory } from "@/modules/categories/enums/default-category.enum.js";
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

    // Upsert so two apps starting at once don't collide on an empty collection
    await this.categoryModel.bulkWrite(
      Object.values(DefaultCategory).map((name) => ({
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
