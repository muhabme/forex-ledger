import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional } from "class-validator";

import { Exists } from "@/lib/rules/exists.rule.js";
import { IsMonth } from "@/lib/rules/is-month.rule.js";
import { Category } from "@/modules/categories/schemas/category.schema.js";

export class ListExpensesRequest {
  @ApiProperty({ description: "The month as YYYY-MM.", example: "2026-11" })
  @IsMonth()
  month!: string;

  @ApiPropertyOptional({
    description: "Only expenses in this category.",
    example: "6b0c8140ca3fb4a1e3608ba2",
  })
  @IsOptional()
  @Exists(Category.name)
  categoryId?: string;
}
