import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";

import { ExpensesController } from "@/modules/expenses/controllers/expenses.controller.js";
import {
  Expense,
  ExpenseSchema,
} from "@/modules/expenses/schemas/expense.schema.js";
import { ExpensesService } from "@/modules/expenses/services/expenses.service.js";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Expense.name, schema: ExpenseSchema }]),
  ],
  controllers: [ExpensesController],
  providers: [ExpensesService],
})
export class ExpensesModule {}
