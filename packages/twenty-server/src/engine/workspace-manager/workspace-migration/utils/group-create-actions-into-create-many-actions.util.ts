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
}): RunnableWorkspaceMigrationAction[] => {
  const groupedActions: RunnableWorkspaceMigrationAction[] = [];
  let pendingCreateActions: AllUniversalWorkspaceMigrationAction<'create'>[] =
    [];

  const flushPendingCreateActions = () => {
    if (pendingCreateActions.length === 1) {
      groupedActions.push(pendingCreateActions[0]);
    }

    if (pendingCreateActions.length > 1) {
      groupedActions.push({
        type: 'createMany',
        metadataName: pendingCreateActions[0].metadataName,
        actions: pendingCreateActions,
      });
    }

    pendingCreateActions = [];
  };

  for (const action of actions) {
    if (action.type !== 'create' || !isBatchableCreateAction(action)) {
      flushPendingCreateActions();
      groupedActions.push(action);
      continue;
    }

    if (
      pendingCreateActions.length > 0 &&
      pendingCreateActions[0].metadataName !== action.metadataName
    ) {
      flushPendingCreateActions();
    }

    pendingCreateActions.push(action);
  }

  flushPendingCreateActions();

  return groupedActions;
};
