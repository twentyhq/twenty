import { APPLY_APPLICATION_JOB_NAME } from 'src/engine/core-modules/application/application-development/jobs/apply-application.job-constants';
import { ApplicationApplyService } from 'src/engine/core-modules/application/application-development/services/application-apply.service';
import { type ApplyApplicationJobData } from 'src/engine/core-modules/application/application-development/types/apply-application-job-data.type';
import { toApplicationLifecycleJobError } from 'src/engine/core-modules/application/application-install/utils/to-application-lifecycle-job-error.util';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import {
  type MessageQueueJobProgressContext,
  type MessageQueueJobRetryContext,
} from 'src/engine/core-modules/message-queue/interfaces/message-queue-job.interface';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';

@Processor(MessageQueue.applicationUpgradeQueue)
export class ApplyApplicationJob {
  constructor(
    private readonly applicationApplyService: ApplicationApplyService,
  ) {}

  @Process(APPLY_APPLICATION_JOB_NAME)
  async handle(
    data: ApplyApplicationJobData,
    {
      updateData,
      updateProgress,
    }: MessageQueueJobProgressContext &
      MessageQueueJobRetryContext<ApplyApplicationJobData>,
  ): Promise<void> {
    const { result: previousResult, ...input } = data;

    try {
      await this.applicationApplyService.applyApplication({
        ...input,
        previousResult,
        saveResult: (result) => updateData({ ...input, result }),
        updateProgress,
      });
    } catch (error) {
      throw toApplicationLifecycleJobError(error);
    }
  }
}
