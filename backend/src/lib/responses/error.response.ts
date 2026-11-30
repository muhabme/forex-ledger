import { ApiProperty } from "@nestjs/swagger";
import { Expose, Type } from "class-transformer";

import { BaseResponse } from "@/lib/responses/base.response.js";

export class FieldErrorResponse extends BaseResponse {
  @ApiProperty({ example: "amount" })
  @Expose()
  property!: string;

  @ApiProperty({
    description: "Each failed rule and its message.",
    example: { isInt: "amount must be an integer number" },
    additionalProperties: { type: "string" },
  })
  @Expose()
  constraints!: Record<string, string>;
}

/** The body of every error response the API sends. */
export class ErrorResponse extends BaseResponse {
  @ApiProperty({ description: "The HTTP status code.", example: 400 })
  @Expose()
  status!: number;

  @ApiProperty({
    description: "The exception's name in constant case.",
    example: "VALIDATION_EXCEPTION",
  })
  @Expose()
  exception!: string;

  @ApiProperty({ example: "The given data was invalid." })
  @Expose()
  message!: string;

  @ApiProperty({
    description:
      "One entry per invalid property for validation errors, otherwise null.",
    type: [FieldErrorResponse],
    nullable: true,
  })
  @Expose()
  @Type(() => FieldErrorResponse)
  errors!: FieldErrorResponse[] | null;
}
