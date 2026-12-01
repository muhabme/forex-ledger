import { Body, Controller, Post } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from "@nestjs/swagger";

import { ErrorResponse } from "@/lib/responses/error.response.js";
import { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";
import { ExpenseResponse } from "@/modules/expenses/responses/expense.response.js";
import { ExpensesService } from "@/modules/expenses/services/expenses.service.js";

@ApiTags("Expenses")
@Controller("expenses")
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  @ApiOperation({ summary: "Record an expense" })
  @ApiCreatedResponse({ type: ExpenseResponse })
  @ApiBadRequestResponse({ description: "Invalid body", type: ErrorResponse })
  @ApiConflictResponse({
    description: "No home currency set yet",
    type: ErrorResponse,
  })
  @ApiUnprocessableEntityResponse({
    description: "No rate for that day, or the amount is too large",
    type: ErrorResponse,
  })
  @ApiServiceUnavailableResponse({
    description: "Frankfurter is down and no earlier rate is saved",
    type: ErrorResponse,
  })
  async create(
    @Body() request: CreateExpenseRequest,
  ): Promise<ExpenseResponse> {
    const expense = await this.expensesService.create(request);

    return ExpenseResponse.from(expense);
  }
}
