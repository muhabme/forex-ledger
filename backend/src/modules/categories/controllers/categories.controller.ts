import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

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
      "Every category an expense can be filed under, sorted by name. A new ledger starts with a set of defaults.",
  })
  @ApiOkResponse({ description: "The categories.", type: [CategoryResponse] })
  async findAll(): Promise<CategoryResponse[]> {
    const categories = await this.categoriesService.findAll();

    return categories.map((category) => CategoryResponse.from(category));
  }
}
