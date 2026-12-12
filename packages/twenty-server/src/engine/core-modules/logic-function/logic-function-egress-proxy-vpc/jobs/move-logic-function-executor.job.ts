import {
  LogicFunctionExecutionException,
  LogicFunctionExecutionExceptionCode,
  LogicFunctionExecutorService,
} from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import {
  MOVE_LOGIC_FUNCTION_EXECUTOR_JOB_NAME,
  type MoveLogicFunctionExecutorJobData,
} from 'src/engine/core-modules/logic-function/logic-function-egress-proxy-vpc/jobs/move-logic-function-executor.job-constants';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';

@Processor(MessageQueue.lambdaVpcMoveQueue)
export class MoveLogicFunctionExecutorJob {
  constructor(
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
  ) {}

  @Process(MOVE_LOGIC_FUNCTION_EXECUTOR_JOB_NAME)
  async handle(data: MoveLogicFunctionExecutorJobData): Promise<void> {
    try {
      await this.logicFunctionExecutorService.moveExecutorForEgressProxy(data);
    } catch (error) {
      const isLogicFunctionGone =
        error instanceof LogicFunctionExecutionException &&
        error.code ===
          LogicFunctionExecutionExceptionCode.LOGIC_FUNCTION_NOT_FOUND;

      if (!isLogicFunctionGone) {
        throw error;
      }
    }
  }
}
