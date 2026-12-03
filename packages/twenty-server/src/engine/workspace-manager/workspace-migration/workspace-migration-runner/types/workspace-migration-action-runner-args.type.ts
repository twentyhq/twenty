import { type QueryRunner } from 'typeorm';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatSearchFieldMetadata } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata.type';
import { type PreallocatedIdByUniversalIdentifierByMetadataName } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import { type FieldMetadataOptionEnumChangeOfMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/field-metadata-option-enum-change.type';
import {
  type AllFlatWorkspaceMigrationAction,
  type AllUniversalWorkspaceMigrationAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export type WorkspaceMigrationActionRunnerArgs<
  TUniversalAction extends AllUniversalWorkspaceMigrationAction,
> = {
  queryRunner: QueryRunner;
  action: TUniversalAction;
  allFlatEntityMaps: AllFlatEntityMaps;
  workspaceId: string;
  flatApplication: FlatApplication;
  preallocatedIdByUniversalIdentifierByMetadataName?: PreallocatedIdByUniversalIdentifierByMetadataName;
  getSearchFieldMetadatasByTsVectorFieldId?: (
    tsVectorFieldMetadataId: string,
  ) => FlatSearchFieldMetadata[];
  fieldMetadataOptionEnumChanges?: ReadonlyMap<
    string,
    FieldMetadataOptionEnumChangeOfMigration
  >;
  shouldDeferActions?: boolean;
};

export type WorkspaceMigrationActionsRunnerArgs<
  TUniversalAction extends AllUniversalWorkspaceMigrationAction,
> = Omit<WorkspaceMigrationActionRunnerArgs<TUniversalAction>, 'action'> & {
  actions: TUniversalAction[];
};

export type WorkspaceMigrationActionRunnerContext<
  TFlatAction extends AllFlatWorkspaceMigrationAction,
  TUniversalAction extends AllUniversalWorkspaceMigrationAction =
    AllUniversalWorkspaceMigrationAction,
> = Omit<WorkspaceMigrationActionRunnerArgs<TUniversalAction>, 'action'> & {
  flatActions: TFlatAction[];
};

export type WorkspaceMigrationFlatActionRunnerContext<
  TFlatAction extends AllFlatWorkspaceMigrationAction,
  TUniversalAction extends AllUniversalWorkspaceMigrationAction =
    AllUniversalWorkspaceMigrationAction,
> = Omit<WorkspaceMigrationActionRunnerArgs<TUniversalAction>, 'action'> & {
  flatAction: TFlatAction;
};

export type WorkspaceMigrationCreateEntityRunnerArgs<
  TUniversalCreateAction extends AllUniversalWorkspaceMigrationAction<'create'>,
> = WorkspaceMigrationActionRunnerArgs<TUniversalCreateAction> & {
  universalFlatEntity: TUniversalCreateAction['flatEntities'][number];
  id: string;
};
