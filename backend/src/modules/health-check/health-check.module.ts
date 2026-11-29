import { Module } from "@nestjs/common";

import { HealthCheckController } from "@/modules/health-check/controllers/health-check.controller.js";

@Module({
  controllers: [HealthCheckController],
})
export class HealthCheckModule {}
