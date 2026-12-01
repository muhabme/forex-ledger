import {
  ConflictException,
  Injectable,
  UnprocessableEntityException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import mongoose from "mongoose";

import { convert } from "@/lib/money/convert.js";
import type { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";
import type { ExpenseDocument } from "@/modules/expenses/schemas/expense.schema.js";
import { Expense } from "@/modules/expenses/schemas/expense.schema.js";
import { RatesService } from "@/modules/rates/services/rates.service.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";

// Midnight UTC keeps a calendar day (YYYY-MM-DD) the same in every time zone
function toUtcDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

// A huge amount can convert to more than a number can store exactly
function toHomeAmount(
  amount: number,
  currency: string,
  homeCurrency: string,
  rate: string,
): number {
  try {
    return convert(amount, currency, homeCurrency, rate);
  } catch (error) {
    if (error instanceof RangeError) {
      throw new UnprocessableEntityException(
        "The amount is too large to convert.",
      );
    }

    throw error;
  }
}

@Injectable()
export class ExpensesService {
  constructor(
    @InjectModel(Expense.name) private readonly expenseModel: Model<Expense>,
    private readonly ratesService: RatesService,
    private readonly settingsService: SettingsService,
  ) {}

  async create(request: CreateExpenseRequest): Promise<ExpenseDocument> {
    const { homeCurrency } = await this.settingsService.find();

    if (homeCurrency === undefined) {
      throw new ConflictException("Choose a home currency first.");
    }

    const { rate, date: rateDate } = await this.ratesService.getRate(
      request.currency,
      homeCurrency,
      request.date,
    );

    return this.expenseModel.create({
      amount: request.amount,
      currency: request.currency,
      date: toUtcDay(request.date),
      category: new mongoose.Types.ObjectId(request.categoryId),
      description: request.description,
      homeCurrency,
      homeAmount: toHomeAmount(
        request.amount,
        request.currency,
        homeCurrency,
        rate,
      ),
      rate,
      rateDate: toUtcDay(rateDate),
    });
  }
}
