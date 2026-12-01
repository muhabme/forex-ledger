import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class CreateCategoryRequest {
  @ApiProperty({
    description:
      "Unique regardless of letter case; leading and trailing spaces are removed.",
    example: "Pets",
    maxLength: 50,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name!: string;
}
