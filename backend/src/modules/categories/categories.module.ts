import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";

import { CategoriesController } from "@/modules/categories/controllers/categories.controller.js";
import {
  Category,
  CategorySchema,
} from "@/modules/categories/schemas/category.schema.js";
import { CategoriesService } from "@/modules/categories/services/categories.service.js";
import {
  Expense,
  ExpenseSchema,
} from "@/modules/expenses/schemas/expense.schema.js";
import {
  Subscription,
  SubscriptionSchema,
} from "@/modules/subscriptions/schemas/subscription.schema.js";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Category.name, schema: CategorySchema },
      { name: Expense.name, schema: ExpenseSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
    ]),
  ],
  controllers: [CategoriesController],
  providers: [CategoriesService],
})
export class CategoriesModule {}
