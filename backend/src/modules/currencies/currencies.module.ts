import { Module } from "@nestjs/common";

import { CurrenciesController } from "@/modules/currencies/controllers/currencies.controller.js";
import { CurrenciesService } from "@/modules/currencies/services/currencies.service.js";

@Module({
  controllers: [CurrenciesController],
  providers: [CurrenciesService],
})
export class CurrenciesModule {}
