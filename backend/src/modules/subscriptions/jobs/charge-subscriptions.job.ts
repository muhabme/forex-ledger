import type {
  BeforeApplicationShutdown,
  OnApplicationBootstrap,
} from "@nestjs/common";
import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";

import { SubscriptionsService } from "@/modules/subscriptions/services/subscriptions.service.js";

@Injectable()
export class ChargeSubscriptionsJob
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  private readonly logger = new Logger(ChargeSubscriptionsJob.name);
  private running: Promise<void> | undefined;

  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  // Don't block startup
  onApplicationBootstrap(): void {
    void this.run();
  }

  // Let a running job finish
  async beforeApplicationShutdown(): Promise<void> {
    await this.running;
  }

  // Reuse the running job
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
