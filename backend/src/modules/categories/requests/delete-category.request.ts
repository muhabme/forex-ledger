import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional } from "class-validator";

import { Exists } from "@/lib/rules/exists.rule.js";
import { Category } from "@/modules/categories/schemas/category.schema.js";

export class DeleteCategoryRequest {
  @ApiPropertyOptional({
    description:
      "The category to move this category's expenses and subscriptions to. Required when any of them use it.",
    example: "6745a1c2e4b0a1b2c3d4e5f6",
  })
  @IsOptional()
  @Exists(Category.name)
  moveTo?: string;
}
