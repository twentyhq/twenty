import { isDefined } from 'twenty-shared/utils';

import { FAILED_CREATE_ACTION_REPORTED_ENTITY_LIMIT } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/failed-create-action-reported-entity-limit.constant';
import { type WorkspaceMigrationRunnerException } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-runner.exception';

export const getWorkspaceMigrationRunnerExceptionReportedAction = ({
  action,
  failedEntityUniversalIdentifier,
}: Pick<
  WorkspaceMigrationRunnerException,
  'action' | 'failedEntityUniversalIdentifier'
>) => {
  if (!isDefined(action) || action.type !== 'create') {
    return action;
  }

  const reportedFlatEntities = isDefined(failedEntityUniversalIdentifier)
    ? action.flatEntities.filter(
        (flatEntity) =>
          flatEntity.universalIdentifier === failedEntityUniversalIdentifier,
      )
    : action.flatEntities.slice(0, FAILED_CREATE_ACTION_REPORTED_ENTITY_LIMIT);

  if (reportedFlatEntities.length === action.flatEntities.length) {
    return action;
  }

  return {
    ...action,
    flatEntities: reportedFlatEntities,
    createdEntityIdByUniversalIdentifier: Object.fromEntries(
      reportedFlatEntities.flatMap(({ universalIdentifier }) => {
        const createdEntityId =
          action.createdEntityIdByUniversalIdentifier?.[universalIdentifier];

        return isDefined(createdEntityId)
          ? [[universalIdentifier, createdEntityId]]
          : [];
      }),
    ),
  };
};
