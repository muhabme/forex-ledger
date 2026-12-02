import type {
  BeforeApplicationShutdown,
  OnApplicationBootstrap,
} from "@nestjs/common";
import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";

import { ExpensesService } from "@/modules/expenses/services/expenses.service.js";

@Injectable()
export class ReplaceProvisionalRatesJob
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  private readonly logger = new Logger(ReplaceProvisionalRatesJob.name);
  private running: Promise<void> | undefined;

  constructor(private readonly expensesService: ExpensesService) {}

  // Don't block startup
  onApplicationBootstrap(): void {
    void this.run();
  }

  // Let a running job finish
  async beforeApplicationShutdown(): Promise<void> {
    await this.running;
  }

  // Reuse the running job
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
