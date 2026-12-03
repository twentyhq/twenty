import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { type RunnableWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-create-many-workspace-migration-action.type';

export const groupCreateActionsIntoCreateManyActions = ({
  actions,
  isBatchableCreateAction,
}: {
  actions: AllUniversalWorkspaceMigrationAction[];
  isBatchableCreateAction: (
    action: AllUniversalWorkspaceMigrationAction<'create'>,
  ) => boolean;
}): RunnableWorkspaceMigrationAction[] =>
  actions.reduce<RunnableWorkspaceMigrationAction[]>(
    (groupedActions, action) => {
      const previousActions = groupedActions.slice(0, -1);
      const lastAction = groupedActions[groupedActions.length - 1];

      if (
        action.type !== 'create' ||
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

      if (lastAction.type === 'create' && isBatchableCreateAction(lastAction)) {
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
