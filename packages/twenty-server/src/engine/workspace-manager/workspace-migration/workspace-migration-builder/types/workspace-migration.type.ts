import { type RunnableWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-create-many-workspace-migration-action.type';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export type WorkspaceMigration<
  TActions extends RunnableWorkspaceMigrationAction =
    AllUniversalWorkspaceMigrationAction,
> = {
  actions: TActions[];
  applicationUniversalIdentifier: string;
};
