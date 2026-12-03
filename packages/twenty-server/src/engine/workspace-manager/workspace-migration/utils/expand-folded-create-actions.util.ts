import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const expandFoldedCreateActions = <
  TAction extends AllUniversalWorkspaceMigrationAction,
>(
  actions: TAction[],
): TAction[] =>
  actions.flatMap((action) => {
    if (
      action.type !== 'create' ||
      !isDefined(action.additionalCreateActions)
    ) {
      return [action];
    }

    const { additionalCreateActions, ...firstCreateAction } = action;

    return [firstCreateAction, ...additionalCreateActions] as TAction[];
  });
