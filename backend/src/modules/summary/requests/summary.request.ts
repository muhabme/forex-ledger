import { ApiProperty } from "@nestjs/swagger";

import { IsMonth } from "@/lib/rules/is-month.rule.js";

export class SummaryRequest {
  @ApiProperty({ description: "The month as YYYY-MM.", example: "2026-11" })
  @IsMonth()
  month!: string;
}
