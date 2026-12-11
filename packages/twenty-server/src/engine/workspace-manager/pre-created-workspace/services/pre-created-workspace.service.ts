import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { type QueryRunner, Repository } from 'typeorm';
import { v4 } from 'uuid';

import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';
import { UpgradeSequenceReaderService } from 'src/engine/core-modules/upgrade/services/upgrade-sequence-reader.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { REFILL_PRE_CREATED_WORKSPACES_JOB_NAME } from 'src/engine/workspace-manager/pre-created-workspace/jobs/refill-pre-created-workspaces.job-constants';
import { type CreatedWorkspace } from 'src/engine/workspace-manager/types/created-workspace.type';

@Injectable()
export class PreCreatedWorkspaceService {
  private readonly logger = new Logger(PreCreatedWorkspaceService.name);

  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly exceptionHandlerService: ExceptionHandlerService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly upgradeMigrationService: UpgradeMigrationService,
    private readonly upgradeSequenceReaderService: UpgradeSequenceReaderService,
    @InjectMessageQueue(MessageQueue.workspaceQueue)
    private readonly workspaceQueueService: MessageQueueService,
  ) {}

  async claim({
    subdomain,
    displayName,
    queryRunner,
  }: {
    subdomain: string;
    displayName: string;
    queryRunner: QueryRunner;
  }): Promise<CreatedWorkspace | undefined> {
    if (this.twentyConfigService.get('PRE_CREATED_WORKSPACE_COUNT') === 0) {
      return undefined;
    }

    const candidate = await queryRunner.manager.findOne(WorkspaceEntity, {
      select: { id: true, workspaceCustomApplicationId: true },
      where: { activationStatus: WorkspaceActivationStatus.PRE_CREATED },
      order: { createdAt: 'ASC' },
      lock: { mode: 'pessimistic_write', onLocked: 'skip_locked' },
    });

    if (
      !isDefined(candidate) ||
      !(await this.isAtNewWorkspaceUpgradeCursor(candidate.id))
    ) {
      return undefined;
    }

    await queryRunner.manager.update(WorkspaceEntity, candidate.id, {
      activationStatus: WorkspaceActivationStatus.PENDING_CREATION,
      createdAt: new Date(),
      subdomain,
      displayName,
      inviteHash: v4(),
    });

    return {
      workspace: await queryRunner.manager.findOneByOrFail(WorkspaceEntity, {
        id: candidate.id,
      }),
      customApplicationUniversalIdentifier:
        candidate.workspaceCustomApplicationId,
    };
  }

  async enqueueRefill(): Promise<void> {
    if (this.twentyConfigService.get('PRE_CREATED_WORKSPACE_COUNT') === 0) {
      return;
    }

    try {
      await this.workspaceQueueService.add(
        REFILL_PRE_CREATED_WORKSPACES_JOB_NAME,
        {},
        { id: REFILL_PRE_CREATED_WORKSPACES_JOB_NAME, isSystemJob: true },
      );
    } catch (error) {
      this.logger.error(
        'Non-critical: failed to enqueue pre-created workspaces refill',
        error,
      );
      this.exceptionHandlerService.captureExceptions([error as Error]);
    }
  }

  private async isAtNewWorkspaceUpgradeCursor(
    workspaceId: string,
  ): Promise<boolean> {
    const lastAttemptedInstanceCommand =
      await this.upgradeMigrationService.getLastAttemptedInstanceCommandOrThrow();

    const newWorkspaceCursor =
      this.upgradeSequenceReaderService.getInitialCursorForNewWorkspace(
        lastAttemptedInstanceCommand,
      );

    const workspaceCursor = (
      await this.upgradeMigrationService.getWorkspaceLastAttemptedCommandName([
        workspaceId,
      ])
    ).get(workspaceId);

    return (
      workspaceCursor?.name === newWorkspaceCursor.name &&
      workspaceCursor.status === newWorkspaceCursor.status
    );
  }

  async findFailedUpgradePreCreatedWorkspaceIds(): Promise<string[]> {
    const preCreatedWorkspaces = await this.workspaceRepository.find({
      select: { id: true },
      where: { activationStatus: WorkspaceActivationStatus.PRE_CREATED },
    });

    const workspaceCursors =
      await this.upgradeMigrationService.getWorkspaceLastAttemptedCommandName(
        preCreatedWorkspaces.map(({ id }) => id),
      );

    return [...workspaceCursors.values()]
      .filter(({ status }) => status === 'failed')
      .map(({ workspaceId }) => workspaceId);
  }
}
