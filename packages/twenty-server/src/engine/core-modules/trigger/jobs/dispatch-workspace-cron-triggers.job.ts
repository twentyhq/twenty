import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { DISPATCH_WORKSPACE_CRON_TRIGGERS_JOB_NAME } from 'src/engine/core-modules/trigger/constants/dispatch-workspace-cron-triggers-job-name.constant';
import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import { type DispatchWorkspaceCronTriggersJobData } from 'src/engine/core-modules/trigger/types/dispatch-workspace-cron-triggers-job-data.type';

// Nothing enqueues it yet: workers must know the job one release before the cron tick fans out per workspace
@Processor(MessageQueue.triggerQueue)
export class DispatchWorkspaceCronTriggersJob {
  constructor(
    private readonly triggerDispatchWorkspaceService: TriggerDispatchWorkspaceService,
  ) {}

  @Process(DISPATCH_WORKSPACE_CRON_TRIGGERS_JOB_NAME)
  async handle({
    workspaceId,
    firedAt,
    targetTypes,
  }: DispatchWorkspaceCronTriggersJobData): Promise<void> {
    await this.triggerDispatchWorkspaceService.dispatchDueCronTriggers({
      workspaceId,
      firedAt: new Date(firedAt),
      targetTypes,
    });
  }
}
