import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { type QueryRunner, Repository } from 'typeorm';
import { v4 } from 'uuid';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';
import { UpgradeSequenceReaderService } from 'src/engine/core-modules/upgrade/services/upgrade-sequence-reader.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

type ClaimedPreCreatedWorkspace = Pick<
  WorkspaceEntity,
  'id' | 'workspaceCustomApplicationId'
>;

type CreatedOrClaimedWorkspace = {
  workspace: WorkspaceEntity;
  customApplicationUniversalIdentifier: string;
};

@Injectable()
export class PreCreatedWorkspaceService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly applicationService: ApplicationService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly upgradeMigrationService: UpgradeMigrationService,
    private readonly upgradeSequenceReaderService: UpgradeSequenceReaderService,
  ) {}

  async createOrClaimPreCreatedWorkspace({
    subdomain,
    displayName,
    queryRunner,
  }: {
    subdomain: string;
    displayName: string;
    queryRunner: QueryRunner;
  }): Promise<CreatedOrClaimedWorkspace> {
    const claimedWorkspace = await this.claimPreCreatedWorkspace(queryRunner);

    if (isDefined(claimedWorkspace)) {
      await queryRunner.manager.update(WorkspaceEntity, claimedWorkspace.id, {
        subdomain,
        displayName,
        inviteHash: v4(),
      });

      return {
        workspace: await queryRunner.manager.findOneByOrFail(WorkspaceEntity, {
          id: claimedWorkspace.id,
        }),
        customApplicationUniversalIdentifier:
          claimedWorkspace.workspaceCustomApplicationId,
      };
    }

    const workspaceId = v4();
    const workspaceCustomApplicationId = v4();

    const workspace = await queryRunner.manager.save(
      WorkspaceEntity,
      queryRunner.manager.create(WorkspaceEntity, {
        id: workspaceId,
        subdomain,
        workspaceCustomApplicationId,
        displayName,
        inviteHash: v4(),
        activationStatus: WorkspaceActivationStatus.PENDING_CREATION,
      }),
    );

    const customApplication =
      await this.applicationService.createWorkspaceCustomApplication(
        { workspaceId, applicationId: workspaceCustomApplicationId },
        queryRunner,
      );

    return {
      workspace,
      customApplicationUniversalIdentifier:
        customApplication.universalIdentifier,
    };
  }

  private async claimPreCreatedWorkspace(
    queryRunner: QueryRunner,
  ): Promise<ClaimedPreCreatedWorkspace | undefined> {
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
    });

    return candidate;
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
