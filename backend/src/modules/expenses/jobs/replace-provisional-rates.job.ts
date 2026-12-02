import type {
  BeforeApplicationShutdown,
  OnApplicationBootstrap,
} from "@nestjs/common";
import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";

import { ExpensesService } from "@/modules/expenses/services/expenses.service.js";

/** Replaces provisional rates once Frankfurter answers again: every hour, and when the back end starts. */
@Injectable()
export class ReplaceProvisionalRatesJob
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  private readonly logger = new Logger(ReplaceProvisionalRatesJob.name);
  private running: Promise<void> | undefined;

  constructor(private readonly expensesService: ExpensesService) {}

  // Not awaited, so a slow or unreachable Frankfurter never holds up startup
  onApplicationBootstrap(): void {
    void this.run();
  }

  // Lets a run in progress finish before the database connection closes
  async beforeApplicationShutdown(): Promise<void> {
    await this.running;
  }

  /** Starts a run, or joins the one already in progress so two never overlap. */
  @Cron(CronExpression.EVERY_HOUR, { name: "replace-provisional-rates" })
  run(): Promise<void> {
    this.running ??= this.replace().finally(() => {
      this.running = undefined;
    });

    return this.running;
  }

  private async replace(): Promise<void> {
    try {
      await this.expensesService.replaceProvisionalRates();
    } catch (error) {
      this.logger.error(error);
    }
  }
}
