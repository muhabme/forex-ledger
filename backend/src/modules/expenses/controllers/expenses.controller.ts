import { Body, Controller, Post } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";
import { ExpenseResponse } from "@/modules/expenses/responses/expense.response.js";
import { ExpensesService } from "@/modules/expenses/services/expenses.service.js";

@ApiTags("Expenses")
@Controller("expenses")
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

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
      "The body failed validation; the message lists every invalid property.",
  })
  async create(
    @Body() request: CreateExpenseRequest,
  ): Promise<ExpenseResponse> {
    const expense = await this.expensesService.create(request);

    return ExpenseResponse.from(expense);
  }
}
