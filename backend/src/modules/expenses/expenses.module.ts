import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";

import { ExpensesController } from "@/modules/expenses/controllers/expenses.controller.js";
import { ReplaceProvisionalRatesJob } from "@/modules/expenses/jobs/replace-provisional-rates.job.js";
import {
  Expense,
  ExpenseSchema,
} from "@/modules/expenses/schemas/expense.schema.js";
import { ExpensesService } from "@/modules/expenses/services/expenses.service.js";
import { RatesModule } from "@/modules/rates/rates.module.js";
import { SettingsModule } from "@/modules/settings/settings.module.js";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Expense.name, schema: ExpenseSchema }]),
    RatesModule,
    SettingsModule,
  ],
  controllers: [ExpensesController],
  providers: [ExpensesService, ReplaceProvisionalRatesJob],
  exports: [ExpensesService],
})
export class ExpensesModule {}
