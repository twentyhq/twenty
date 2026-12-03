import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const expandBatchedCreateActions = (
  actions: AllUniversalWorkspaceMigrationAction[],
): AllUniversalWorkspaceMigrationAction[] =>
  actions.flatMap((action) => {
    if (
      action.type !== 'create' ||
      !isDefined(action.additionalUniversalFlatEntities)
    ) {
      return [action];
    }

    const {
      additionalUniversalFlatEntities,
      additionalIdByUniversalIdentifier,
      ...firstCreateAction
    } = action;

    return [
      firstCreateAction,
      ...additionalUniversalFlatEntities.map(
        (flatEntity) =>
          ({
            ...firstCreateAction,
            flatEntity,
            id: additionalIdByUniversalIdentifier?.[
              flatEntity.universalIdentifier
            ],
          }) as AllUniversalWorkspaceMigrationAction,
      ),
    ];
  });
