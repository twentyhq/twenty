import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { WorkspaceService } from 'src/engine/core-modules/workspace/services/workspace.service';
import { REFILL_PRE_CREATED_WORKSPACES_JOB_NAME } from 'src/engine/workspace-manager/pre-created-workspace/jobs/refill-pre-created-workspaces-job-name.constant';

@Processor(MessageQueue.workspaceQueue)
export class RefillPreCreatedWorkspacesJob {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Process(REFILL_PRE_CREATED_WORKSPACES_JOB_NAME)
  async handle(): Promise<void> {
    await this.workspaceService.refillPreCreatedWorkspaces();
  }
}
