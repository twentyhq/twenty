import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

// TODO(@charlesBochet): drop once twenty-cli reads flatEntities from SyncAction
export const fromWorkspaceMigrationActionsToSingleEntityActions = (
  actions: AllUniversalWorkspaceMigrationAction[],
) =>
  actions.map((action) => {
    if (action.type !== 'create') {
      return action;
    }

    const { flatEntities, ...actionWithoutFlatEntities } = action;

    return { ...actionWithoutFlatEntities, flatEntity: flatEntities[0] };
  });
