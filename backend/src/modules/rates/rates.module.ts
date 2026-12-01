import { Module } from "@nestjs/common";

import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";
import { RatesService } from "@/modules/rates/services/rates.service.js";

@Module({
  providers: [FrankfurterClient, RatesService],
  exports: [RatesService],
})
export class RatesModule {}
