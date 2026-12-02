import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { ErrorResponse } from "@/lib/responses/error.response.js";
import { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";
import { ListExpensesRequest } from "@/modules/expenses/requests/list-expenses.request.js";
import { ExpenseResponse } from "@/modules/expenses/responses/expense.response.js";
import { ExpensesService } from "@/modules/expenses/services/expenses.service.js";

@ApiTags("Expenses")
@Controller("expenses")
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  @ApiOperation({
    summary: "List a month's expenses",
    description:
      "The expenses dated in the month, optionally of one category, newest first.",
  })
  @ApiOkResponse({ description: "The expenses.", type: [ExpenseResponse] })
  @ApiBadRequestResponse({
    description:
      "month is not YYYY-MM, or categoryId is not an existing category.",
    type: ErrorResponse,
  })
  async findByMonth(
    @Query() request: ListExpensesRequest,
  ): Promise<ExpenseResponse[]> {
    const expenses = await this.expensesService.findByMonth(request);

    return expenses.map((expense) => ExpenseResponse.from(expense));
  }

  @Post()
  @ApiOperation({
    summary: "Record an expense",
    description:
      "Saves an expense in the currency it was paid in. Properties not listed in the request body are ignored.",
  })
  @ApiCreatedResponse({
    description: "The saved expense.",
    type: ExpenseResponse,
  })
  @ApiBadRequestResponse({
    description:
      "The body failed validation; `errors` lists every invalid property.",
    type: ErrorResponse,
  })
  async create(
    @Body() request: CreateExpenseRequest,
  ): Promise<ExpenseResponse> {
    const expense = await this.expensesService.create(request);

    return ExpenseResponse.from(expense);
  }
}
