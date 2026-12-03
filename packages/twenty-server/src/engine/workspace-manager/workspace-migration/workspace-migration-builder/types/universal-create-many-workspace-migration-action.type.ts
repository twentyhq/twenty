import { type AllMetadataName } from 'twenty-shared/metadata';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export type UniversalCreateManyWorkspaceMigrationAction = {
  type: 'createMany';
  metadataName: AllMetadataName;
  actions: AllUniversalWorkspaceMigrationAction<'create'>[];
};

export type RunnableWorkspaceMigrationAction =
  | AllUniversalWorkspaceMigrationAction
  | UniversalCreateManyWorkspaceMigrationAction;
