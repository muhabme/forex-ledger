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
    example: "6745a1c2e4b0a1b2c3d4e5f6",
  })
  @IsOptional()
  @Exists(Category.name)
  categoryId?: string;
}
