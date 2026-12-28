import { type ObjectRecordEvent } from 'twenty-shared/database-events';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { type MessageQueueJobContext } from 'src/engine/core-modules/message-queue/interfaces/message-queue-job.interface';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import { type TriggerTargetType } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

export type DispatchRecordEventTriggersJobData = {
  workspaceEventBatch: WorkspaceEventBatch<ObjectRecordEvent>;
  targetTypes: TriggerTargetType[];
};

// Nothing enqueues it yet: workers must know the job one release before emitters send it
@Processor(MessageQueue.triggerQueue)
export class DispatchRecordEventTriggersJob {
  constructor(
    private readonly triggerDispatchWorkspaceService: TriggerDispatchWorkspaceService,
  ) {}

  @Process(DispatchRecordEventTriggersJob.name)
  async handle(
    { workspaceEventBatch, targetTypes }: DispatchRecordEventTriggersJobData,
    { jobId }: MessageQueueJobContext,
  ): Promise<void> {
    await this.triggerDispatchWorkspaceService.dispatchRecordEventBatch({
      workspaceEventBatch,
      targetTypes,
      dispatchId: jobId,
    });
  }
}
