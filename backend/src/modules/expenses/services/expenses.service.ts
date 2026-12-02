import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model, Types } from "mongoose";
import mongoose from "mongoose";

import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { convert } from "@/lib/money/convert.js";
import type { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";
import type { ListExpensesRequest } from "@/modules/expenses/requests/list-expenses.request.js";
import type { UpdateExpenseRequest } from "@/modules/expenses/requests/update-expense.request.js";
import type { ExpenseDocument } from "@/modules/expenses/schemas/expense.schema.js";
import { Expense } from "@/modules/expenses/schemas/expense.schema.js";
import { RatesService } from "@/modules/rates/services/rates.service.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";

@Injectable()
export class ExpensesService {
  private readonly logger = new Logger(ExpensesService.name);

  constructor(
    @InjectModel(Expense.name) private readonly expenseModel: Model<Expense>,
    private readonly ratesService: RatesService,
    private readonly settingsService: SettingsService,
  ) {}

  /** Saves the expense with its amount converted to the home currency at the rate of its date. */
  async create(request: CreateExpenseRequest): Promise<ExpenseDocument> {
    const { homeCurrency } = await this.settingsService.find();

    if (homeCurrency === undefined) {
      throw new ConflictException("Choose a home currency first.");
    }

    const {
      rate,
      date: rateDate,
      isProvisional,
    } = await this.ratesService.getRate(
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
      homeAmount: convert(request.amount, request.currency, homeCurrency, rate),
      rate,
      rateDate: toUtcDay(rateDate),
      provisional: isProvisional,
    });
  }

  /** The expenses of a month (YYYY-MM), optionally of one category, newest first. */
  async findByMonth({
    month,
    categoryId,
  }: ListExpensesRequest): Promise<ExpenseDocument[]> {
    const start = toUtcDay(`${month}-01`);
    const end = new Date(start);

    end.setUTCMonth(end.getUTCMonth() + 1);

    return (
      this.expenseModel
        .find({
          date: { $gte: start, $lt: end },
          ...(categoryId === undefined
            ? {}
            : { category: new mongoose.Types.ObjectId(categoryId) }),
        })
        // Same-day expenses: the one added last first. Ids grow with each insert,
        // even within the same millisecond, unlike createdAt.
        .sort({ date: -1, _id: -1 })
    );
  }

  /**
   * Changes the given fields. A new date or currency takes the rate of that
   * date and currency. any change to the amount, date or currency recalculates
   * the converted amount.
   */
  async update(
    id: Types.ObjectId,
    request: UpdateExpenseRequest,
  ): Promise<ExpenseDocument> {
    const expense = await this.expenseModel.findById(id);

    if (expense === null) {
      throw new NotFoundException("Expense not found.");
    }

    if (request.amount !== undefined) {
      expense.amount = request.amount;
    }

    if (request.currency !== undefined) {
      expense.currency = request.currency;
    }

    if (request.date !== undefined) {
      expense.date = toUtcDay(request.date);
    }

    if (request.categoryId !== undefined) {
      expense.category = new mongoose.Types.ObjectId(request.categoryId);
    }

    if (request.description !== undefined) {
      expense.description = request.description ?? undefined;
    }

    // Mongoose only marks a field modified when its value actually changed.
    if (expense.isModified("currency") || expense.isModified("date")) {
      const exchangeRate = await this.ratesService.getRate(
        expense.currency,
        expense.homeCurrency,
        fromUtcDay(expense.date),
      );

      expense.rate = exchangeRate.rate;
      expense.rateDate = toUtcDay(exchangeRate.date);
      expense.provisional = exchangeRate.isProvisional;
    }

    expense.homeAmount = convert(
      expense.amount,
      expense.currency,
      expense.homeCurrency,
      expense.rate,
    );

    return expense.save();
  }

  async delete(id: Types.ObjectId): Promise<void> {
    const deleted = await this.expenseModel.findByIdAndDelete(id);

    if (deleted === null) {
      throw new NotFoundException("Expense not found.");
    }
  }

  /**
   * Asks again for the rate of each provisional expense and, where Frankfurter
   * now answers, replaces its stand-in rate and converted amount. Stops at the
   * first one Frankfurter still cannot answer, and the next run tries again.
   */
  async replaceProvisionalRates(): Promise<void> {
    const expenses = await this.expenseModel
      .find({ provisional: true })
      .sort({ date: 1 });

    for (const expense of expenses) {
      let exchangeRate;

      try {
        exchangeRate = await this.ratesService.getRate(
          expense.currency,
          expense.homeCurrency,
          fromUtcDay(expense.date),
        );
      } catch (error) {
        // Frankfurter has no rate for that day at all; the stand-in stays.
        if (error instanceof UnprocessableEntityException) {
          this.logger.warn(`Expense ${expense.id}: ${error.message}`);
          continue;
        }

        throw error;
      }

      if (exchangeRate.isProvisional) {
        return;
      }

      expense.rate = exchangeRate.rate;
      expense.rateDate = toUtcDay(exchangeRate.date);
      expense.homeAmount = convert(
        expense.amount,
        expense.currency,
        expense.homeCurrency,
        exchangeRate.rate,
      );
      expense.provisional = false;
      await expense.save();
    }
  }
}
