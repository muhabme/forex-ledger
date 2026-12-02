import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";

import {
  Category,
  CategorySchema,
} from "@/modules/categories/schemas/category.schema.js";
import {
  Expense,
  ExpenseSchema,
} from "@/modules/expenses/schemas/expense.schema.js";
import { SettingsModule } from "@/modules/settings/settings.module.js";
import { SummaryController } from "@/modules/summary/controllers/summary.controller.js";
import { SummaryService } from "@/modules/summary/services/summary.service.js";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Expense.name, schema: ExpenseSchema },
      { name: Category.name, schema: CategorySchema },
    ]),
    SettingsModule,
  ],
  controllers: [SummaryController],
  providers: [SummaryService],
})
export class SummaryModule {}
