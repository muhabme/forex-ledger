import { Body, Controller, Get, Put } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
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
    description:
      "homeCurrency is null until the user picks one. The front end asks for it on first run.",
  })
  @ApiOkResponse({ description: "The settings.", type: SettingsResponse })
  async find(): Promise<SettingsResponse> {
    return SettingsResponse.from(await this.settingsService.find());
  }

  @Put()
  @ApiOperation({
    summary: "Set the home currency",
    description:
      "Changing it converts every expense to the new home currency at the rate of its own date. Saved rates are reused, and if Frankfurter is unreachable the last saved rate is used and marked provisional.",
  })
  @ApiOkResponse({
    description: "The updated settings.",
    type: SettingsResponse,
  })
  @ApiBadRequestResponse({
    description: "homeCurrency is not a supported currency.",
    type: ErrorResponse,
  })
  @ApiServiceUnavailableResponse({
    description:
      "An expense needs a rate that Frankfurter can't give and none is saved. Nothing was changed.",
    type: ErrorResponse,
  })
  async update(
    @Body() request: UpdateSettingsRequest,
  ): Promise<SettingsResponse> {
    return SettingsResponse.from(await this.settingsService.update(request));
  }
}
