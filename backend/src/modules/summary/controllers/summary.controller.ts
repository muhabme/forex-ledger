import { Controller, Get, Query } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { ErrorResponse } from "@/lib/responses/error.response.js";
import { SummaryRequest } from "@/modules/summary/requests/summary.request.js";
import { SummaryResponse } from "@/modules/summary/responses/summary.response.js";
import { SummaryService } from "@/modules/summary/services/summary.service.js";

@ApiTags("Summary")
@Controller("summary")
export class SummaryController {
  constructor(private readonly summaryService: SummaryService) {}

  @Get()
  @ApiOperation({
    summary: "Total a month per category and subscription",
    description:
      "In the home currency, largest first. Expenses entered by hand are added up per category, and subscription charges per subscription.",
  })
  @ApiOkResponse({ description: "The month's totals.", type: SummaryResponse })
  @ApiBadRequestResponse({
    description: "month is not YYYY-MM.",
    type: ErrorResponse,
  })
  @ApiConflictResponse({
    description: "No home currency has been chosen yet.",
    type: ErrorResponse,
  })
  async forMonth(@Query() request: SummaryRequest): Promise<SummaryResponse> {
    return SummaryResponse.from(
      await this.summaryService.forMonth(request.month),
    );
  }
}
