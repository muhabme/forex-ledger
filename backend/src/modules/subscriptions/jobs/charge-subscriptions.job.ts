import type {
  BeforeApplicationShutdown,
  OnApplicationBootstrap,
} from "@nestjs/common";
import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";

import { SubscriptionsService } from "@/modules/subscriptions/services/subscriptions.service.js";

// Records due charges every day at midnight UTC, and when the back end starts
// to catch up on days it was down
@Injectable()
export class ChargeSubscriptionsJob
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  private readonly logger = new Logger(ChargeSubscriptionsJob.name);
  private running: Promise<void> | undefined;

  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  // Not awaited, so a slow or unreachable Frankfurter never holds up startup
  onApplicationBootstrap(): void {
    void this.run();
  }

  // Lets a run in progress finish before the database connection closes
  async beforeApplicationShutdown(): Promise<void> {
    await this.running;
  }

  // Joins the run in progress instead of starting a second one
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT, {
    name: "charge-subscriptions",
    timeZone: "UTC",
  })
  run(): Promise<void> {
    this.running ??= this.charge().finally(() => {
      this.running = undefined;
    });

    return this.running;
  }

  private async charge(): Promise<void> {
    try {
      await this.subscriptionsService.chargeAllDue();
    } catch (error) {
      this.logger.error(error);
    }
  }
}
