import { isDefined } from 'twenty-shared/utils';

import { BATCHABLE_CREATE_METADATA_NAMES } from 'src/engine/workspace-manager/workspace-migration/constant/batchable-create-metadata-names.constant';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { type RunnableWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-create-many-workspace-migration-action.type';

const isBatchableCreateAction = (
  action: RunnableWorkspaceMigrationAction,
): action is AllUniversalWorkspaceMigrationAction<'create'> =>
  action.type === 'create' &&
  BATCHABLE_CREATE_METADATA_NAMES.some(
    (metadataName) => metadataName === action.metadataName,
  );

export const groupCreateActionsIntoCreateManyActions = (
  actions: AllUniversalWorkspaceMigrationAction[],
): RunnableWorkspaceMigrationAction[] =>
  actions.reduce<RunnableWorkspaceMigrationAction[]>(
    (groupedActions, action) => {
      const previousActions = groupedActions.slice(0, -1);
      const lastAction = groupedActions[groupedActions.length - 1];

      if (
        !isBatchableCreateAction(action) ||
        !isDefined(lastAction) ||
        lastAction.metadataName !== action.metadataName
      ) {
        return [...groupedActions, action];
      }

      if (lastAction.type === 'createMany') {
        return [
          ...previousActions,
          { ...lastAction, actions: [...lastAction.actions, action] },
        ];
      }

      if (isBatchableCreateAction(lastAction)) {
        return [
          ...previousActions,
          {
            type: 'createMany',
            metadataName: action.metadataName,
            actions: [lastAction, action],
          },
        ];
      }

      return [...groupedActions, action];
    },
    [],
  );
