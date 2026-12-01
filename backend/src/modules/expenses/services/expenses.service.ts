import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import mongoose from "mongoose";

import type { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";
import type { ExpenseDocument } from "@/modules/expenses/schemas/expense.schema.js";
import { Expense } from "@/modules/expenses/schemas/expense.schema.js";

@Injectable()
export class ExpensesService {
  constructor(
    @InjectModel(Expense.name) private readonly expenseModel: Model<Expense>,
  ) {}

  async create(request: CreateExpenseRequest): Promise<ExpenseDocument> {
    return this.expenseModel.create({
      amount: request.amount,
      currency: request.currency,
      // Midnight UTC keeps the calendar day the same in every time zone.
      date: new Date(`${request.date}T00:00:00.000Z`),
      category: new mongoose.Types.ObjectId(request.categoryId),
      description: request.description,
    });
  }
}
