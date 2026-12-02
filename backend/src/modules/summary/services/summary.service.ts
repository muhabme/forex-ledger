import { ConflictException, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model, Types } from "mongoose";

import { monthRange } from "@/lib/helpers/utc-day.js";
import { Category } from "@/modules/categories/schemas/category.schema.js";
import { Expense } from "@/modules/expenses/schemas/expense.schema.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";

interface CategoryTotal {
  categoryId: Types.ObjectId;
  name: string;
  total: number;
  count: number;
  provisional: boolean;
}

export interface Summary {
  month: string;
  homeCurrency: string;
  total: number;
  provisional: boolean;
  categories: CategoryTotal[];
}

@Injectable()
export class SummaryService {
  constructor(
    @InjectModel(Expense.name) private readonly expenseModel: Model<Expense>,
    @InjectModel(Category.name)
    private readonly categoryModel: Model<Category>,
    private readonly settingsService: SettingsService,
  ) {}

  async forMonth(month: string): Promise<Summary> {
    const { homeCurrency } = await this.settingsService.find();

    if (homeCurrency === undefined) {
      throw new ConflictException("Choose a home currency first.");
    }

    const { start, end } = monthRange(month);
    const categories = await this.expenseModel.aggregate<CategoryTotal>([
      { $match: { date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$homeAmount" },
          count: { $sum: 1 },
          provisional: { $max: "$provisional" },
        },
      },
      {
        $lookup: {
          from: this.categoryModel.collection.name,
          localField: "_id",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: "$category" },
      { $sort: { total: -1, "category.name": 1 } },
      {
        $project: {
          _id: 0,
          categoryId: "$_id",
          name: "$category.name",
          total: 1,
          count: 1,
          provisional: 1,
        },
      },
    ]);

    return {
      month,
      homeCurrency,
      total: categories.reduce((sum, { total }) => sum + total, 0),
      provisional: categories.some(({ provisional }) => provisional),
      categories,
    };
  }
}
