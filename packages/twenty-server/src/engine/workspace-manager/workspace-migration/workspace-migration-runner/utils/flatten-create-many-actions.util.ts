import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { type RunnableWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-create-many-workspace-migration-action.type';

export const flattenCreateManyActions = (
  actions: RunnableWorkspaceMigrationAction[],
): AllUniversalWorkspaceMigrationAction[] =>
  actions.flatMap((action) =>
    action.type === 'createMany' ? action.actions : [action],
  );
