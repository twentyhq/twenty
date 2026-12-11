import { InjectRepository } from '@nestjs/typeorm';

import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { Repository } from 'typeorm';

import { PostgresAdvisoryLockService } from 'src/database/typeorm/postgres-advisory-lock.service';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceService } from 'src/engine/core-modules/workspace/services/workspace.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { REFILL_PRE_CREATED_WORKSPACES_JOB_NAME } from 'src/engine/workspace-manager/pre-created-workspace/jobs/refill-pre-created-workspaces.job-constants';
import { PreCreatedWorkspaceService } from 'src/engine/workspace-manager/pre-created-workspace/services/pre-created-workspace.service';

@Processor(MessageQueue.workspaceQueue)
export class RefillPreCreatedWorkspacesJob {
  constructor(
    private readonly preCreatedWorkspaceService: PreCreatedWorkspaceService,
    private readonly workspaceService: WorkspaceService,
    private readonly postgresAdvisoryLockService: PostgresAdvisoryLockService,
    private readonly twentyConfigService: TwentyConfigService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  @Process(REFILL_PRE_CREATED_WORKSPACES_JOB_NAME)
  async handle(): Promise<void> {
    await this.postgresAdvisoryLockService.tryWithLock(
      REFILL_PRE_CREATED_WORKSPACES_JOB_NAME,
      async () => {
        const failedUpgradeWorkspaceIds =
          await this.preCreatedWorkspaceService.findFailedUpgradePreCreatedWorkspaceIds();

        for (const workspaceId of failedUpgradeWorkspaceIds) {
          await this.workspaceService.deleteWorkspace(workspaceId);
        }

        const targetCount = this.twentyConfigService.get(
          'PRE_CREATED_WORKSPACE_COUNT',
        );
        const preCreatedWorkspaceCount = await this.workspaceRepository.count({
          where: { activationStatus: WorkspaceActivationStatus.PRE_CREATED },
        });

        for (
          let count = preCreatedWorkspaceCount;
          count < targetCount;
          count++
        ) {
          await this.workspaceService.buildPreCreatedWorkspace();
        }
      },
    );
  }
}
