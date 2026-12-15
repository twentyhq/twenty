import { isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import {
  And,
  type FindOperator,
  type FindOptionsWhere,
  In,
  Raw,
} from 'typeorm';

import { activationStatusIn } from 'src/database/commands/command-runners/utils/activation-status-in.util';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { UPGRADABLE_WORKSPACE_ACTIVATION_STATUSES } from 'src/engine/workspace-manager/workspace-version/constants/upgradable-workspace-activation-statuses.constant';

const hasUpgradeCursor = Raw((alias) => {
  const quotedAlias = alias
    .split('.')
    .map((aliasPart) => `"${aliasPart.replace(/"/g, '')}"`)
    .join('.');

  return `EXISTS (SELECT 1 FROM "core"."upgradeMigration" WHERE "upgradeMigration"."workspaceId" = ${quotedAlias})`;
});

export const buildUpgradableWorkspacesWhere = (
  id?: FindOperator<string>,
): FindOptionsWhere<WorkspaceEntity>[] => [
  {
    activationStatus: activationStatusIn(
      UPGRADABLE_WORKSPACE_ACTIVATION_STATUSES,
    ),
    ...(isDefined(id) ? { id } : {}),
  },
  {
    activationStatus: In([
      WorkspaceActivationStatus.PENDING_CREATION,
      WorkspaceActivationStatus.ONGOING_CREATION,
    ]),
    id: isDefined(id) ? And(id, hasUpgradeCursor) : hasUpgradeCursor,
  },
];
