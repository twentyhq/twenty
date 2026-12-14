import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { WorkspaceService } from 'src/engine/core-modules/workspace/services/workspace.service';

@Processor(MessageQueue.workspaceQueue)
export class RefillPreCreatedWorkspacePoolJob {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Process(RefillPreCreatedWorkspacePoolJob.name)
  async handle(): Promise<void> {
    await this.workspaceService.refillPreCreatedWorkspacePool();
  }
}
