import type { OnApplicationBootstrap, OnModuleInit } from "@nestjs/common";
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

import { isDuplicateKeyError } from "@/lib/helpers/is-duplicate-key-error.js";
import { fromUtcDay, monthRange, toUtcDay } from "@/lib/helpers/utc-day.js";
import { convert } from "@/lib/money/convert.js";
import type { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";
import type { ListExpensesRequest } from "@/modules/expenses/requests/list-expenses.request.js";
import type { UpdateExpenseRequest } from "@/modules/expenses/requests/update-expense.request.js";
import type { ExpenseDocument } from "@/modules/expenses/schemas/expense.schema.js";
import { Expense } from "@/modules/expenses/schemas/expense.schema.js";
import type { ExchangeRate } from "@/modules/rates/services/rates.service.js";
import { RatesService } from "@/modules/rates/services/rates.service.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";

@Injectable()
export class ExpensesService implements OnModuleInit, OnApplicationBootstrap {
  private readonly logger = new Logger(ExpensesService.name);

  constructor(
    @InjectModel(Expense.name) private readonly expenseModel: Model<Expense>,
    private readonly ratesService: RatesService,
    private readonly settingsService: SettingsService,
  ) {}

  onModuleInit(): void {
    this.settingsService.onHomeCurrencyChange((homeCurrency) =>
      this.convertAllTo(homeCurrency),
    );
  }

  // Wait for the unique (subscription, date) index
  async onApplicationBootstrap(): Promise<void> {
    await this.expenseModel.init();
  }

  // Converts the amount to the home currency at the rate of the expense's date.
  // subscription is set when a subscription's charge creates the expense
  async create(
    request: CreateExpenseRequest,
    subscription?: Types.ObjectId,
  ): Promise<ExpenseDocument> {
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
      subscription,
      homeCurrency,
      homeAmount: convert(request.amount, request.currency, homeCurrency, rate),
      rate,
      rateDate: toUtcDay(rateDate),
      provisional: isProvisional,
    });
  }

  async findByMonth({
    month,
    categoryId,
  }: ListExpensesRequest): Promise<ExpenseDocument[]> {
    const { start, end } = monthRange(month);

    return (
      this.expenseModel
        .find({
          date: { $gte: start, $lt: end },
          ...(categoryId === undefined
            ? {}
            : { category: new mongoose.Types.ObjectId(categoryId) }),
        })
        // _id keeps insert order for same-day expenses, even within the same
        // millisecond, which createdAt doesn't
        .sort({ date: -1, _id: -1 })
    );
  }

  async findById(id: Types.ObjectId): Promise<ExpenseDocument> {
    const expense = await this.expenseModel.findById(id);

    if (expense === null) {
      throw new NotFoundException("Expense not found.");
    }

    return expense;
  }

  // A new date or currency gets a new rate, and the converted amount is always
  // recalculated
  async update(
    id: Types.ObjectId,
    request: UpdateExpenseRequest,
  ): Promise<ExpenseDocument> {
    const expense = await this.findById(id);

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

    // isModified stays false if the same value was sent again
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

    try {
      return await expense.save();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(
          "This subscription already has a charge on that day.",
        );
      }

      throw error;
    }
  }

  // Gets every rate before writing anything, so one missing rate leaves all
  // expenses untouched. Saved rates are reused, so switching back is instant
  async convertAllTo(homeCurrency: string): Promise<void> {
    const expenses = await this.expenseModel.find();
    const rates = new Map<string, ExchangeRate>();
    const updates = [];

    for (const expense of expenses) {
      const day = fromUtcDay(expense.date);
      const key = `${expense.currency}/${day}`;
      let exchangeRate = rates.get(key);

      if (exchangeRate === undefined) {
        exchangeRate = await this.ratesService.getRate(
          expense.currency,
          homeCurrency,
          day,
        );
        rates.set(key, exchangeRate);
      }

      updates.push({
        updateOne: {
          filter: { _id: expense._id },
          update: {
            $set: {
              homeCurrency,
              homeAmount: convert(
                expense.amount,
                expense.currency,
                homeCurrency,
                exchangeRate.rate,
              ),
              rate: exchangeRate.rate,
              rateDate: toUtcDay(exchangeRate.date),
              provisional: exchangeRate.isProvisional,
            },
          },
        },
      });
    }

    if (updates.length > 0) {
      await this.expenseModel.bulkWrite(updates);
    }
  }

  async delete(id: Types.ObjectId): Promise<void> {
    const deleted = await this.expenseModel.findByIdAndDelete(id);

    if (deleted === null) {
      throw new NotFoundException("Expense not found.");
    }
  }

  // Retries provisional expenses oldest first, and stops at the first one
  // Frankfurter still can't answer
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
        // Frankfurter has no rate for that day at all, so keep the stand-in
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
