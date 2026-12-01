import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";

import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";
import { Rate, RateSchema } from "@/modules/rates/schemas/rate.schema.js";
import { RatesService } from "@/modules/rates/services/rates.service.js";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Rate.name, schema: RateSchema }]),
  ],
  providers: [FrankfurterClient, RatesService],
  exports: [RatesService],
})
export class RatesModule {}
