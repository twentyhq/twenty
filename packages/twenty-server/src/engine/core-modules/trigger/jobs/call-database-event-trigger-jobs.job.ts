import { type ObjectRecordEvent } from 'twenty-shared/database-events';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { type MessageQueueJobContext } from 'src/engine/core-modules/message-queue/interfaces/message-queue-job.interface';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

// TODO(@FelixMalfait): remove in 2.78. Emitters of 2.76 enqueue this name, and their jobs can outlive them
@Processor(MessageQueue.triggerQueue)
export class CallDatabaseEventTriggerJobsJob {
  constructor(
    private readonly triggerDispatchWorkspaceService: TriggerDispatchWorkspaceService,
  ) {}

  @Process(CallDatabaseEventTriggerJobsJob.name)
  async handle(
    workspaceEventBatch: WorkspaceEventBatch<ObjectRecordEvent>,
    { jobId }: MessageQueueJobContext,
  ): Promise<void> {
    await this.triggerDispatchWorkspaceService.dispatchRecordEventBatch({
      workspaceEventBatch,
      targetTypes: ['LOGIC_FUNCTION'],
      dispatchId: jobId,
    });
  }
}
