import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const splitUniversalCreateActionPerFlatEntity = <
  TAction extends AllUniversalWorkspaceMigrationAction<'create'>,
>(
  action: TAction,
): TAction[] =>
  action.flatEntities.map((flatEntity) => ({
    ...action,
    flatEntities: [flatEntity],
  }));
