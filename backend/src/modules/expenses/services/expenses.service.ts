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
import {
  RATE_LOOKUPS_AT_ONCE,
  RatesService,
} from "@/modules/rates/services/rates.service.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";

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

  async onApplicationBootstrap(): Promise<void> {
    // Wait for the unique index
    await this.expenseModel.init();
  }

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

    const expense = await this.expenseModel.create({
      amount: request.amount,
      currency: request.currency,
      date: toUtcDay(request.date),
      category: new mongoose.Types.ObjectId(request.categoryId),
      description: request.description,
      subscription,
      homeCurrency,
      homeAmount: toHomeAmount(
        request.amount,
        request.currency,
        homeCurrency,
        rate,
      ),
      rate,
      rateDate: toUtcDay(rateDate),
      provisional: isProvisional,
    });
    const current = await this.settingsService.find();

    // The home currency changed while the rate was looked up
    if (
      current.homeCurrency !== undefined &&
      current.homeCurrency !== homeCurrency
    ) {
      await this.convertAllTo(current.homeCurrency);

      return this.findById(expense._id);
    }

    return expense;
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

    expense.homeAmount = toHomeAmount(
      expense.amount,
      expense.currency,
      expense.homeCurrency,
      expense.rate,
    );

    // Saves nothing if a home currency change converted it meanwhile
    expense.$where = { homeCurrency: expense.homeCurrency };

    try {
      return await expense.save();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(
          "This subscription already has a charge on that day.",
        );
      }

      if (error instanceof mongoose.Error.DocumentNotFoundError) {
        throw new ConflictException(
          "The expense changed while saving. Try again.",
        );
      }

      throw error;
    }
  }

  // All rates are fetched before anything is written, so a missing one
  // changes nothing
  async convertAllTo(homeCurrency: string): Promise<void> {
    const expenses = await this.expenseModel.find({
      homeCurrency: { $ne: homeCurrency },
    });
    const lookups = new Map<
      string,
      { currency: string; day: string; sameRate: ExpenseDocument[] }
    >();

    for (const expense of expenses) {
      const day = fromUtcDay(expense.date);
      const key = `${expense.currency}/${day}`;
      const lookup = lookups.get(key) ?? {
        currency: expense.currency,
        day,
        sameRate: [],
      };

      lookup.sameRate.push(expense);
      lookups.set(key, lookup);
    }

    const pending = [...lookups.values()];
    const updates = [];

    // A few at a time, so a long history doesn't flood Frankfurter
    for (let start = 0; start < pending.length; start += RATE_LOOKUPS_AT_ONCE) {
      const converted = await Promise.all(
        pending
          .slice(start, start + RATE_LOOKUPS_AT_ONCE)
          .map(async ({ currency, day, sameRate }) => {
            const exchangeRate = await this.ratesService.getRate(
              currency,
              homeCurrency,
              day,
            );

            return sameRate.map((expense) => ({
              updateOne: {
                filter: { _id: expense._id },
                update: {
                  $set: {
                    homeCurrency,
                    homeAmount: toHomeAmount(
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
            }));
          }),
      );

      updates.push(...converted.flat());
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

      // Matches nothing if the home currency changed since the expense was read
      await this.expenseModel.updateOne(
        { _id: expense._id, homeCurrency: expense.homeCurrency },
        {
          $set: {
            rate: exchangeRate.rate,
            rateDate: toUtcDay(exchangeRate.date),
            homeAmount: toHomeAmount(
              expense.amount,
              expense.currency,
              expense.homeCurrency,
              exchangeRate.rate,
            ),
            provisional: false,
          },
        },
      );
    }
  }
}
