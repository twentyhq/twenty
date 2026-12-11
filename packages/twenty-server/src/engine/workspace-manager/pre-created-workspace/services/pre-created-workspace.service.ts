import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { DataSource, type QueryRunner } from 'typeorm';
import { v4 } from 'uuid';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';
import { UpgradeSequenceReaderService } from 'src/engine/core-modules/upgrade/services/upgrade-sequence-reader.service';
import { type UpgradeMigrationStatus } from 'src/engine/core-modules/upgrade/upgrade-migration.entity';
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
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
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

    const lastAttemptedInstanceCommand =
      await this.upgradeMigrationService.getLastAttemptedInstanceCommandOrThrow();

    const { name, status } =
      this.upgradeSequenceReaderService.getInitialCursorForNewWorkspace(
        lastAttemptedInstanceCommand,
      );

    const [claimedWorkspaces]: [ClaimedPreCreatedWorkspace[], number] =
      await queryRunner.query(
        `UPDATE "core"."workspace"
         SET "activationStatus" = $1, "createdAt" = now()
         WHERE "id" = (
           SELECT "workspace"."id"
           FROM "core"."workspace" "workspace"
           CROSS JOIN LATERAL (
             SELECT "name", "status"
             FROM "core"."upgradeMigration"
             WHERE "workspaceId" = "workspace"."id"
             ORDER BY "createdAt" DESC
             LIMIT 1
           ) "upgradeCursor"
           WHERE "workspace"."activationStatus" = $2
             AND "upgradeCursor"."name" = $3
             AND "upgradeCursor"."status" = $4
           ORDER BY "workspace"."createdAt"
           LIMIT 1
           FOR UPDATE OF "workspace" SKIP LOCKED
         )
         RETURNING "id", "workspaceCustomApplicationId"`,
        [
          WorkspaceActivationStatus.PENDING_CREATION,
          WorkspaceActivationStatus.PRE_CREATED,
          name,
          status,
        ],
      );

    return claimedWorkspaces[0];
  }

  async findFailedUpgradePreCreatedWorkspaceIds(): Promise<string[]> {
    const failedWorkspaces: { id: string }[] = await this.coreDataSource.query(
      `SELECT "workspace"."id"
       FROM "core"."workspace" "workspace"
       CROSS JOIN LATERAL (
         SELECT "status"
         FROM "core"."upgradeMigration"
         WHERE "workspaceId" = "workspace"."id"
         ORDER BY "createdAt" DESC
         LIMIT 1
       ) "upgradeCursor"
       WHERE "workspace"."activationStatus" = $1
         AND "upgradeCursor"."status" = $2`,
      [
        WorkspaceActivationStatus.PRE_CREATED,
        'failed' satisfies UpgradeMigrationStatus,
      ],
    );

    return failedWorkspaces.map(({ id }) => id);
  }
}
