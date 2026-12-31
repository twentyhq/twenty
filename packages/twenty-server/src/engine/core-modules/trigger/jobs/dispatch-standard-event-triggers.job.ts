import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { DISPATCH_STANDARD_EVENT_TRIGGERS_JOB_NAME } from 'src/engine/core-modules/trigger/constants/dispatch-standard-event-triggers-job-name.constant';
import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import { type DispatchStandardEventTriggersJobData } from 'src/engine/core-modules/trigger/types/dispatch-standard-event-triggers-job-data.type';

@Processor(MessageQueue.triggerQueue)
export class DispatchStandardEventTriggersJob {
  constructor(
    private readonly triggerDispatchWorkspaceService: TriggerDispatchWorkspaceService,
  ) {}

  @Process(DISPATCH_STANDARD_EVENT_TRIGGERS_JOB_NAME)
  async handle(data: DispatchStandardEventTriggersJobData): Promise<void> {
    await this.triggerDispatchWorkspaceService.dispatchAppEventOccurrence(data);
  }
}
