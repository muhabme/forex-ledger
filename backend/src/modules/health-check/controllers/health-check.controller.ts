import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { Connection } from "mongoose";
import mongoose from "mongoose";

import { ErrorResponse } from "@/lib/responses/error.response.js";
import { HealthCheckResponse } from "@/modules/health-check/responses/health-check.response.js";

@ApiTags("Health")
@Controller("health")
export class HealthCheckController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  @ApiOperation({
    summary: "Check the API and its database",
    description:
      "Used by the front end before it renders, and by Docker's healthcheck.",
  })
  @ApiOkResponse({
    description: "The API is running and connected to MongoDB.",
    type: HealthCheckResponse,
  })
  @ApiServiceUnavailableResponse({
    description: "The API is running but cannot reach MongoDB.",
    type: ErrorResponse,
  })
  check(): HealthCheckResponse {
    if (this.connection.readyState !== mongoose.ConnectionStates.connected) {
      throw new ServiceUnavailableException("The database is unavailable.");
    }

    return HealthCheckResponse.from({ status: "ok", database: "up" });
  }
}
