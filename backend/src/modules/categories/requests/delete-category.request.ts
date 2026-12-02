import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional } from "class-validator";

import { Exists } from "@/lib/rules/exists.rule.js";
import { Category } from "@/modules/categories/schemas/category.schema.js";

export class DeleteCategoryRequest {
  @ApiPropertyOptional({
    description:
      "Where to move its expenses and subscriptions. Required when the category is in use.",
    example: "6b0c8140ca3fb4a1e3608ba2",
  })
  @IsOptional()
  @Exists(Category.name)
  moveTo?: string;
}
