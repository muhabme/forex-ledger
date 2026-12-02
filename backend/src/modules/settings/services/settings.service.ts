import type { OnApplicationBootstrap } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";

import type { UpdateSettingsRequest } from "@/modules/settings/requests/update-settings.request.js";
import {
  Settings,
  SETTINGS_KEY,
} from "@/modules/settings/schemas/settings.schema.js";

// Called before saving (throwing cancels it) and again after
export type HomeCurrencyChangeHandler = (homeCurrency: string) => Promise<void>;

@Injectable()
export class SettingsService implements OnApplicationBootstrap {
  private readonly homeCurrencyChangeHandlers: HomeCurrencyChangeHandler[] = [];

  constructor(
    @InjectModel(Settings.name) private readonly settingsModel: Model<Settings>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    // Wait for the unique index
    await this.settingsModel.init();
  }

  async find(): Promise<Partial<Settings>> {
    return (await this.settingsModel.findOne({ key: SETTINGS_KEY })) ?? {};
  }

  // Other modules hook in here so settings doesn't depend on them
  onHomeCurrencyChange(handler: HomeCurrencyChangeHandler): void {
    this.homeCurrencyChangeHandlers.push(handler);
  }

  // Also runs when the currency stays the same, which finishes a change that
  // failed halfway
  async update(request: UpdateSettingsRequest): Promise<Settings> {
    await this.runHomeCurrencyChangeHandlers(request.homeCurrency);

    const settings = await this.settingsModel.findOneAndUpdate(
      { key: SETTINGS_KEY },
      { $set: { homeCurrency: request.homeCurrency } },
      { upsert: true, returnDocument: "after" },
    );

    await this.runHomeCurrencyChangeHandlers(request.homeCurrency);

    return settings;
  }

  private async runHomeCurrencyChangeHandlers(
    homeCurrency: string,
  ): Promise<void> {
    for (const handler of this.homeCurrencyChangeHandlers) {
      await handler(homeCurrency);
    }
  }
}
