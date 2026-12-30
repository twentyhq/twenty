import { SentryCronMonitor } from 'src/engine/core-modules/cron/sentry-cron-monitor.decorator';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { TRIGGER_CRON_PATTERN } from 'src/engine/core-modules/trigger/crons/trigger-cron-pattern.constant';
import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';

// TODO(@FelixMalfait): remove in 2.78. A tick scheduled by 2.76 under this name can still be waiting when workers of 2.77 start
@Processor(MessageQueue.cronQueue)
export class AgentCronTriggerCronJob {
  constructor(
    private readonly triggerDispatchWorkspaceService: TriggerDispatchWorkspaceService,
  ) {}

  @Process(AgentCronTriggerCronJob.name)
  @SentryCronMonitor(AgentCronTriggerCronJob.name, TRIGGER_CRON_PATTERN)
  async handle(): Promise<void> {
    await this.triggerDispatchWorkspaceService.enqueueDueCronTriggerDispatches({
      targetTypes: ['AGENT', 'CONVERSATION'],
    });
  }
}
