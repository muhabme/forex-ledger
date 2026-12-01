import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";

import { SettingsController } from "@/modules/settings/controllers/settings.controller.js";
import {
  Settings,
  SettingsSchema,
} from "@/modules/settings/schemas/settings.schema.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Settings.name, schema: SettingsSchema },
    ]),
  ],
  controllers: [SettingsController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
