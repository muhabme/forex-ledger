import type { OnApplicationBootstrap } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";

import type { UpdateSettingsRequest } from "@/modules/settings/requests/update-settings.request.js";
import {
  Settings,
  SETTINGS_KEY,
} from "@/modules/settings/schemas/settings.schema.js";

// Runs before a new home currency is saved, throwing cancels the change
export type HomeCurrencyChangeHandler = (homeCurrency: string) => Promise<void>;

@Injectable()
export class SettingsService implements OnApplicationBootstrap {
  private readonly homeCurrencyChangeHandlers: HomeCurrencyChangeHandler[] = [];

  constructor(
    @InjectModel(Settings.name) private readonly settingsModel: Model<Settings>,
  ) {}

  // Wait for the unique key index so there is only ever one settings document
  async onApplicationBootstrap(): Promise<void> {
    await this.settingsModel.init();
  }

  // Empty until the home currency is set for the first time
  async find(): Promise<Partial<Settings>> {
    return (await this.settingsModel.findOne({ key: SETTINGS_KEY })) ?? {};
  }

  // Lets other modules react to a home currency change without settings depending on them
  onHomeCurrencyChange(handler: HomeCurrencyChangeHandler): void {
    this.homeCurrencyChangeHandlers.push(handler);
  }

  async update(request: UpdateSettingsRequest): Promise<Settings> {
    const { homeCurrency } = await this.find();

    if (request.homeCurrency !== homeCurrency) {
      for (const handler of this.homeCurrencyChangeHandlers) {
        await handler(request.homeCurrency);
      }
    }

    return this.settingsModel.findOneAndUpdate(
      { key: SETTINGS_KEY },
      { $set: { homeCurrency: request.homeCurrency } },
      { upsert: true, returnDocument: "after" },
    );
  }
}
