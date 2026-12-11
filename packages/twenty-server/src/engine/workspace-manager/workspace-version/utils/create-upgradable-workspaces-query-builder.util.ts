import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { Brackets, type Repository, type SelectQueryBuilder } from 'typeorm';

import { activationStatusIn } from 'src/database/commands/command-runners/utils/activation-status-in.util';
import { UpgradeMigrationEntity } from 'src/engine/core-modules/upgrade/upgrade-migration.entity';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { UPGRADABLE_WORKSPACE_ACTIVATION_STATUSES } from 'src/engine/workspace-manager/workspace-version/constants/upgradable-workspace-activation-statuses.constant';

export const createUpgradableWorkspacesQueryBuilder = (
  workspaceRepository: Repository<WorkspaceEntity>,
): SelectQueryBuilder<WorkspaceEntity> => {
  const upgradeCursorExistsQuery = workspaceRepository.manager
    .getRepository(UpgradeMigrationEntity)
    .createQueryBuilder('upgradeMigration')
    .select('1')
    .where('"upgradeMigration"."workspaceId" = "workspace"."id"')
    .getQuery();

  return workspaceRepository.createQueryBuilder('workspace').where(
    new Brackets((statusQueryBuilder) => {
      statusQueryBuilder
        .where({
          activationStatus: activationStatusIn(
            UPGRADABLE_WORKSPACE_ACTIVATION_STATUSES,
          ),
        })
        // A claimed pre-created workspace is built and has a cursor before activation
        .orWhere(
          new Brackets((claimedQueryBuilder) => {
            claimedQueryBuilder
              .where({
                activationStatus: WorkspaceActivationStatus.PENDING_CREATION,
              })
              .andWhere(`EXISTS (${upgradeCursorExistsQuery})`);
          }),
        );
    }),
  );
};
