import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import {
  WARM_UP_APPLICATION_JOB_NAME,
  type WarmUpApplicationJobData,
} from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-application.job-constants';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';

@Processor(MessageQueue.lambdaManagementQueue)
export class WarmUpApplicationJob {
  constructor(
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
  ) {}

  @Process(WARM_UP_APPLICATION_JOB_NAME)
  async handle(data: WarmUpApplicationJobData): Promise<void> {
    await this.logicFunctionExecutorService.warmUpApplication(data);
  }
}
