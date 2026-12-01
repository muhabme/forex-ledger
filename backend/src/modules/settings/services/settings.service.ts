import type { OnApplicationBootstrap } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";

import type { UpdateSettingsRequest } from "@/modules/settings/requests/update-settings.request.js";
import {
  Settings,
  SETTINGS_KEY,
} from "@/modules/settings/schemas/settings.schema.js";

@Injectable()
export class SettingsService implements OnApplicationBootstrap {
  constructor(
    @InjectModel(Settings.name) private readonly settingsModel: Model<Settings>,
  ) {}

  // Waits for the unique key index, which keeps the settings to one document.
  async onApplicationBootstrap(): Promise<void> {
    await this.settingsModel.init();
  }

  /** The ledger's settings. all unset until the first update creates the document. */
  async find(): Promise<Partial<Settings>> {
    return (await this.settingsModel.findOne({ key: SETTINGS_KEY })) ?? {};
  }

  async update(request: UpdateSettingsRequest): Promise<Settings> {
    return this.settingsModel.findOneAndUpdate(
      { key: SETTINGS_KEY },
      { $set: { homeCurrency: request.homeCurrency } },
      { upsert: true, returnDocument: "after" },
    );
  }
}
