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
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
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
    description: "Newest first.",
  })
  @ApiOkResponse({ type: [ExpenseResponse] })
  @ApiBadRequestResponse({
    description: "Invalid month or categoryId",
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
  @ApiOkResponse({ type: ExpenseResponse })
  @ApiBadRequestResponse({ description: "Invalid id", type: ErrorResponse })
  @ApiNotFoundResponse({
    description: "Expense not found",
    type: ErrorResponse,
  })
  async findById(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<ExpenseResponse> {
    return ExpenseResponse.from(await this.expensesService.findById(id));
  }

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

  @Patch(":id")
  @ApiOperation({
    summary: "Change an expense",
    description:
      "Only the fields sent change. A new date or currency gets a new rate.",
  })
  @ApiOkResponse({ type: ExpenseResponse })
  @ApiBadRequestResponse({
    description: "Invalid id or body",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "Expense not found",
    type: ErrorResponse,
  })
  @ApiConflictResponse({
    description: "That subscription already has a charge on the new date",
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
  async update(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
    @Body() request: UpdateExpenseRequest,
  ): Promise<ExpenseResponse> {
    return ExpenseResponse.from(await this.expensesService.update(id, request));
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete an expense" })
  @ApiNoContentResponse({ description: "Deleted" })
  @ApiBadRequestResponse({ description: "Invalid id", type: ErrorResponse })
  @ApiNotFoundResponse({
    description: "Expense not found",
    type: ErrorResponse,
  })
  async delete(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    await this.expensesService.delete(id);
  }
}
