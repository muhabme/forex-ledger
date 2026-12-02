import { ApiPropertyOptional, OmitType, PartialType } from "@nestjs/swagger";
import { IsOptional, IsString, MaxLength } from "class-validator";

import { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";

export class UpdateExpenseRequest extends PartialType(
  OmitType(CreateExpenseRequest, ["description"]),
  // null fails like any bad value, except for description
  { skipNullProperties: false },
) {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: "null removes the description.",
    example: "Lunch",
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string | null;
}
