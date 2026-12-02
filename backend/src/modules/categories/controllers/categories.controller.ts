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
    description:
      "Every category an expense can be filed under, sorted by name regardless of letter case. A new ledger starts with a set of defaults.",
  })
  @ApiOkResponse({ description: "The categories.", type: [CategoryResponse] })
  async findAll(): Promise<CategoryResponse[]> {
    const categories = await this.categoriesService.findAll();

    return categories.map((category) => CategoryResponse.from(category));
  }

  @Post()
  @ApiOperation({ summary: "Add a category" })
  @ApiCreatedResponse({
    description: "The new category.",
    type: CategoryResponse,
  })
  @ApiBadRequestResponse({
    description: "The name is invalid.",
    type: ErrorResponse,
  })
  @ApiConflictResponse({
    description:
      "A category with this name already exists, in any letter case.",
    type: ErrorResponse,
  })
  async create(
    @Body() request: CreateCategoryRequest,
  ): Promise<CategoryResponse> {
    return CategoryResponse.from(await this.categoriesService.create(request));
  }

  @Patch(":id")
  @ApiOperation({ summary: "Rename a category" })
  @ApiParam({ name: "id", description: "The category's id." })
  @ApiOkResponse({
    description: "The renamed category.",
    type: CategoryResponse,
  })
  @ApiBadRequestResponse({
    description: "The id or the name is invalid.",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "No category has this id.",
    type: ErrorResponse,
  })
  @ApiConflictResponse({
    description: "Another category has this name, in any letter case.",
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
    description:
      "A category that expenses or subscriptions use can only be deleted with a replacement (moveTo). They are moved there first.",
  })
  @ApiParam({ name: "id", description: "The category's id." })
  @ApiNoContentResponse({ description: "The category was deleted." })
  @ApiBadRequestResponse({
    description:
      "The id is invalid, or moveTo is not another existing category.",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "No category has this id.",
    type: ErrorResponse,
  })
  @ApiConflictResponse({
    description:
      "Expenses or subscriptions use this category and no moveTo was given.",
    type: ErrorResponse,
  })
  async delete(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
    @Query() request: DeleteCategoryRequest,
  ): Promise<void> {
    await this.categoriesService.delete(id, request);
  }
}
