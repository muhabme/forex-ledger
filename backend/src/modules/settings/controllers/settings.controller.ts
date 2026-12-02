import { Body, Controller, Get, Put } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from "@nestjs/swagger";

import { ErrorResponse } from "@/lib/responses/error.response.js";
import { UpdateSettingsRequest } from "@/modules/settings/requests/update-settings.request.js";
import { SettingsResponse } from "@/modules/settings/responses/settings.response.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";

@ApiTags("Settings")
@Controller("settings")
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({
    summary: "Get the ledger's settings",
    description: "homeCurrency is null until one is picked.",
  })
  @ApiOkResponse({ type: SettingsResponse })
  async find(): Promise<SettingsResponse> {
    return SettingsResponse.from(await this.settingsService.find());
  }

  @Put()
  @ApiOperation({
    summary: "Set the home currency",
    description: "Converts all expenses to the new currency.",
  })
  @ApiOkResponse({ type: SettingsResponse })
  @ApiBadRequestResponse({
    description: "Unsupported currency",
    type: ErrorResponse,
  })
  @ApiUnprocessableEntityResponse({
    description: "No rate for one of the days, or an amount is too large",
    type: ErrorResponse,
  })
  @ApiServiceUnavailableResponse({
    description: "Frankfurter is down and no earlier rate is saved",
    type: ErrorResponse,
  })
  async update(
    @Body() request: UpdateSettingsRequest,
  ): Promise<SettingsResponse> {
    return SettingsResponse.from(await this.settingsService.update(request));
  }
}
