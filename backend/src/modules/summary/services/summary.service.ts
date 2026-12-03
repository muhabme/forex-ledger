import { ConflictException, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model, Types } from "mongoose";

import { monthRange } from "@/lib/helpers/utc-day.js";
import { Category } from "@/modules/categories/schemas/category.schema.js";
import { Expense } from "@/modules/expenses/schemas/expense.schema.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";
import { Subscription } from "@/modules/subscriptions/schemas/subscription.schema.js";

interface CategoryTotal {
  categoryId: Types.ObjectId;
  name: string;
  total: number;
  count: number;
  provisional: boolean;
}

interface SubscriptionTotal {
  subscriptionId: Types.ObjectId;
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
  subscriptions: { total: number; items: SubscriptionTotal[] };
}

function sumOf(totals: { total: number }[]): number {
  return totals.reduce((sum, { total }) => sum + total, 0);
}

@Injectable()
export class SummaryService {
  constructor(
    @InjectModel(Expense.name) private readonly expenseModel: Model<Expense>,
    @InjectModel(Category.name)
    private readonly categoryModel: Model<Category>,
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<Subscription>,
    private readonly settingsService: SettingsService,
  ) {}

  async forMonth(month: string): Promise<Summary> {
    const { homeCurrency } = await this.settingsService.find();

    if (homeCurrency === undefined) {
      throw new ConflictException("Choose a home currency first.");
    }

    const { start, end } = monthRange(month);
    const [categories, subscriptions] = await Promise.all([
      this.categoryTotals(start, end),
      this.subscriptionTotals(start, end),
    ]);

    return {
      month,
      homeCurrency,
      total: sumOf(categories) + sumOf(subscriptions),
      provisional: [...categories, ...subscriptions].some(
        ({ provisional }) => provisional,
      ),
      categories,
      subscriptions: { total: sumOf(subscriptions), items: subscriptions },
    };
  }

  // Expenses entered by hand, since subscription charges are totalled apart
  private async categoryTotals(
    start: Date,
    end: Date,
  ): Promise<CategoryTotal[]> {
    return this.expenseModel.aggregate<CategoryTotal>([
      {
        $match: {
          date: { $gte: start, $lt: end },
          subscription: { $exists: false },
        },
      },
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
  }

  // A deleted subscription's charges keep the name they were charged with
  private async subscriptionTotals(
    start: Date,
    end: Date,
  ): Promise<SubscriptionTotal[]> {
    return this.expenseModel.aggregate<SubscriptionTotal>([
      {
        $match: {
          date: { $gte: start, $lt: end },
          subscription: { $exists: true },
        },
      },
      { $sort: { date: 1 } },
      {
        $group: {
          _id: "$subscription",
          total: { $sum: "$homeAmount" },
          count: { $sum: 1 },
          provisional: { $max: "$provisional" },
          chargedAs: { $last: "$description" },
        },
      },
      {
        $lookup: {
          from: this.subscriptionModel.collection.name,
          localField: "_id",
          foreignField: "_id",
          as: "subscription",
        },
      },
      {
        $project: {
          _id: 0,
          subscriptionId: "$_id",
          name: {
            $ifNull: [{ $first: "$subscription.name" }, "$chargedAs"],
          },
          total: 1,
          count: 1,
          provisional: 1,
        },
      },
      { $sort: { total: -1, name: 1 } },
    ]);
  }
}
