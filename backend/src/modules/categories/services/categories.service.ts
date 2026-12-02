import type { OnApplicationBootstrap } from "@nestjs/common";
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model, Types } from "mongoose";

import { ValidationException } from "@/lib/exceptions/validation.exception.js";
import { isDuplicateKeyError } from "@/lib/helpers/is-duplicate-key-error.js";
import { defaultCategory } from "@/modules/categories/enums/default-category.enum.js";
import type { CreateCategoryRequest } from "@/modules/categories/requests/create-category.request.js";
import type { DeleteCategoryRequest } from "@/modules/categories/requests/delete-category.request.js";
import type { UpdateCategoryRequest } from "@/modules/categories/requests/update-category.request.js";
import type { CategoryDocument } from "@/modules/categories/schemas/category.schema.js";
import {
  Category,
  CATEGORY_NAME_COLLATION,
} from "@/modules/categories/schemas/category.schema.js";
import { Expense } from "@/modules/expenses/schemas/expense.schema.js";
import { Subscription } from "@/modules/subscriptions/schemas/subscription.schema.js";

const DUPLICATE_NAME = "A category with this name already exists.";

@Injectable()
export class CategoriesService implements OnApplicationBootstrap {
  constructor(
    @InjectModel(Category.name)
    private readonly categoryModel: Model<Category>,
    @InjectModel(Expense.name)
    private readonly expenseModel: Model<Expense>,
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<Subscription>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    // Mongoose builds indexes in the background, so wait for the unique name
    // index before any request can save a duplicate
    await this.categoryModel.init();

    const categories = await this.categoryModel.countDocuments();
    const hasCategories = categories > 0;

    if (hasCategories) {
      return;
    }

    // Upsert so apps starting at the same time (like parallel test workers)
    // don't collide when they all see an empty collection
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
    return this.categoryModel
      .find()
      .collation(CATEGORY_NAME_COLLATION)
      .sort({ name: 1 });
  }

  // The unique index catches duplicates instead of a lookup first, so two
  // requests saving the same name at once can't both succeed
  async create(request: CreateCategoryRequest): Promise<CategoryDocument> {
    try {
      return await this.categoryModel.create({ name: request.name });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(DUPLICATE_NAME);
      }

      throw error;
    }
  }

  async update(
    id: Types.ObjectId,
    request: UpdateCategoryRequest,
  ): Promise<CategoryDocument> {
    const category = await this.findOrFail(id);

    category.name = request.name;

    try {
      return await category.save();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(DUPLICATE_NAME);
      }

      throw error;
    }
  }

  // Expenses and subscriptions in the category are moved to moveTo first.
  // Without moveTo, a category in use can't be deleted
  async delete(
    id: Types.ObjectId,
    { moveTo }: DeleteCategoryRequest,
  ): Promise<void> {
    if (moveTo !== undefined && id.equals(moveTo)) {
      throw new ValidationException([
        {
          property: "moveTo",
          constraints: {
            isOtherCategory: "moveTo must be a different category",
          },
        },
      ]);
    }

    const category = await this.findOrFail(id);
    const [expense, subscription] = await Promise.all([
      this.expenseModel.exists({ category: id }),
      this.subscriptionModel.exists({ category: id }),
    ]);
    const isInUse = expense !== null || subscription !== null;

    if (isInUse && moveTo === undefined) {
      throw new ConflictException(
        "This category is used by expenses or subscriptions. Choose a category to move them to (moveTo).",
      );
    }

    if (isInUse) {
      await this.expenseModel.updateMany(
        { category: id },
        { category: moveTo },
      );
      await this.subscriptionModel.updateMany(
        { category: id },
        { category: moveTo },
      );
    }

    await category.deleteOne();
  }

  private async findOrFail(id: Types.ObjectId): Promise<CategoryDocument> {
    const category = await this.categoryModel.findById(id);

    if (category === null) {
      throw new NotFoundException("Category not found.");
    }

    return category;
  }
}
