import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { DataSource, type QueryRunner } from 'typeorm';

import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';
import { UpgradeSequenceReaderService } from 'src/engine/core-modules/upgrade/services/upgrade-sequence-reader.service';
import { type UpgradeMigrationStatus } from 'src/engine/core-modules/upgrade/upgrade-migration.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

type ClaimedPooledWorkspace = Pick<
  WorkspaceEntity,
  'id' | 'workspaceCustomApplicationId'
>;

@Injectable()
export class WorkspacePoolService {
  constructor(
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly upgradeMigrationService: UpgradeMigrationService,
    private readonly upgradeSequenceReaderService: UpgradeSequenceReaderService,
  ) {}

  async claimPooledWorkspace(
    queryRunner: QueryRunner,
  ): Promise<ClaimedPooledWorkspace | undefined> {
    if (this.twentyConfigService.get('WORKSPACE_POOL_SIZE') === 0) {
      return undefined;
    }

    const lastAttemptedInstanceCommand =
      await this.upgradeMigrationService.getLastAttemptedInstanceCommandOrThrow();

    const { name, status } =
      this.upgradeSequenceReaderService.getInitialCursorForNewWorkspace(
        lastAttemptedInstanceCommand,
      );

    const [claimedWorkspaces]: [ClaimedPooledWorkspace[], number] =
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
          WorkspaceActivationStatus.POOLED,
          name,
          status,
        ],
      );

    return claimedWorkspaces[0];
  }

  async findFailedUpgradePooledWorkspaceIds(): Promise<string[]> {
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
        WorkspaceActivationStatus.POOLED,
        'failed' satisfies UpgradeMigrationStatus,
      ],
    );

    return failedWorkspaces.map(({ id }) => id);
  }
}
