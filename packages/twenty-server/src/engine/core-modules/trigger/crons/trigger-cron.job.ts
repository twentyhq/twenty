import { SentryCronMonitor } from 'src/engine/core-modules/cron/sentry-cron-monitor.decorator';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { TRIGGER_CRON_PATTERN } from 'src/engine/core-modules/trigger/crons/trigger-cron-pattern.constant';
import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';

// One tick a minute for every trigger: it only enqueues a job per workspace that has cron triggers
@Processor(MessageQueue.cronQueue)
export class TriggerCronJob {
  constructor(
    private readonly triggerDispatchWorkspaceService: TriggerDispatchWorkspaceService,
  ) {}

  @Process(TriggerCronJob.name)
  @SentryCronMonitor(TriggerCronJob.name, TRIGGER_CRON_PATTERN)
  async handle(): Promise<void> {
    await this.triggerDispatchWorkspaceService.enqueueDueCronTriggerDispatches();
  }
}
