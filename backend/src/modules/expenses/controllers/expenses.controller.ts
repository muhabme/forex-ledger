import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { ParseObjectIdPipe } from "@nestjs/mongoose";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiServiceUnavailableResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { Types } from "mongoose";

import { ErrorResponse } from "@/lib/responses/error.response.js";
import { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";
import { ListExpensesRequest } from "@/modules/expenses/requests/list-expenses.request.js";
import { UpdateExpenseRequest } from "@/modules/expenses/requests/update-expense.request.js";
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

  @Get(":id")
  @ApiOperation({ summary: "Get an expense" })
  @ApiParam({ name: "id", description: "The expense's id." })
  @ApiOkResponse({ description: "The expense.", type: ExpenseResponse })
  @ApiBadRequestResponse({
    description: "The id is invalid.",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "No expense has this id.",
    type: ErrorResponse,
  })
  async findById(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<ExpenseResponse> {
    return ExpenseResponse.from(await this.expensesService.findById(id));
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
      "The body failed validation. errors lists every invalid property.",
    type: ErrorResponse,
  })
  async create(
    @Body() request: CreateExpenseRequest,
  ): Promise<ExpenseResponse> {
    const expense = await this.expensesService.create(request);

    return ExpenseResponse.from(expense);
  }

  @Patch(":id")
  @ApiOperation({
    summary: "Change an expense",
    description:
      "Only the fields sent change. A new date or currency takes the rate of that date and currency (provisional if Frankfurter is unreachable); a new amount is converted at the expense's rate.",
  })
  @ApiParam({ name: "id", description: "The expense's id." })
  @ApiOkResponse({ description: "The changed expense.", type: ExpenseResponse })
  @ApiBadRequestResponse({
    description: "The id or a field is invalid.",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "No expense has this id.",
    type: ErrorResponse,
  })
  @ApiConflictResponse({
    description:
      "The expense is a subscription's charge, and the new date already has another charge of it.",
    type: ErrorResponse,
  })
  @ApiServiceUnavailableResponse({
    description:
      "A new rate is needed, Frankfurter is unreachable and no earlier rate is saved.",
    type: ErrorResponse,
  })
  async update(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
    @Body() request: UpdateExpenseRequest,
  ): Promise<ExpenseResponse> {
    return ExpenseResponse.from(await this.expensesService.update(id, request));
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete an expense" })
  @ApiParam({ name: "id", description: "The expense's id." })
  @ApiNoContentResponse({ description: "The expense was deleted." })
  @ApiBadRequestResponse({
    description: "The id is invalid.",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "No expense has this id.",
    type: ErrorResponse,
  })
  async delete(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    await this.expensesService.delete(id);
  }
}
