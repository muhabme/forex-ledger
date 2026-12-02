import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, Matches } from "class-validator";

import { Exists } from "@/lib/rules/exists.rule.js";
import { Category } from "@/modules/categories/schemas/category.schema.js";

export class ListExpensesRequest {
  @ApiProperty({ description: "The month as YYYY-MM.", example: "2026-11" })
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: "month must be YYYY-MM" })
  month!: string;

  @ApiPropertyOptional({
    description: "Only expenses in this category.",
    example: "6745a1c2e4b0a1b2c3d4e5f6",
  })
  @IsOptional()
  @Exists(Category.name)
  categoryId?: string;
}
