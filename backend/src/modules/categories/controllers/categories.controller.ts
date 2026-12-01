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
  ApiTags,
} from "@nestjs/swagger";
import type { Types } from "mongoose";

import { ErrorResponse } from "@/lib/responses/error.response.js";
import { CreateCategoryRequest } from "@/modules/categories/requests/create-category.request.js";
import { DeleteCategoryRequest } from "@/modules/categories/requests/delete-category.request.js";
import { UpdateCategoryRequest } from "@/modules/categories/requests/update-category.request.js";
import { CategoryResponse } from "@/modules/categories/responses/category.response.js";
import { CategoriesService } from "@/modules/categories/services/categories.service.js";

@ApiTags("Categories")
@Controller("categories")
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({
    summary: "List the categories",
    description: "Sorted by name, case-insensitive.",
  })
  @ApiOkResponse({ type: [CategoryResponse] })
  async findAll(): Promise<CategoryResponse[]> {
    const categories = await this.categoriesService.findAll();

    return categories.map((category) => CategoryResponse.from(category));
  }

  @Post()
  @ApiOperation({ summary: "Add a category" })
  @ApiCreatedResponse({ type: CategoryResponse })
  @ApiBadRequestResponse({ description: "Invalid name", type: ErrorResponse })
  @ApiConflictResponse({
    description: "Name already taken",
    type: ErrorResponse,
  })
  async create(
    @Body() request: CreateCategoryRequest,
  ): Promise<CategoryResponse> {
    return CategoryResponse.from(await this.categoriesService.create(request));
  }

  @Patch(":id")
  @ApiOperation({ summary: "Rename a category" })
  @ApiOkResponse({ type: CategoryResponse })
  @ApiBadRequestResponse({
    description: "Invalid id or name",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "Category not found",
    type: ErrorResponse,
  })
  @ApiConflictResponse({
    description: "Name already taken",
    type: ErrorResponse,
  })
  async update(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
    @Body() request: UpdateCategoryRequest,
  ): Promise<CategoryResponse> {
    return CategoryResponse.from(
      await this.categoriesService.update(id, request),
    );
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Delete a category",
    description: "Pass moveTo when the category is in use.",
  })
  @ApiNoContentResponse({ description: "Deleted" })
  @ApiBadRequestResponse({
    description: "Invalid id or moveTo",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "Category not found",
    type: ErrorResponse,
  })
  @ApiConflictResponse({
    description: "Category in use and no moveTo given",
    type: ErrorResponse,
  })
  async delete(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
    @Query() request: DeleteCategoryRequest,
  ): Promise<void> {
    await this.categoriesService.delete(id, request);
  }
}
