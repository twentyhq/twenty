import { type AllMetadataName } from 'twenty-shared/metadata';

import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { type ExtractUniversalForeignKeyAggregatorForMetadataName } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/constants/all-universal-flat-entity-foreign-key-aggregator-properties.constant';
import { type WORKSPACE_MIGRATION_ACTION_TYPE } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/workspace-migration-action-type.constant';

export type BaseUniversalCreateWorkspaceMigrationAction<
  T extends AllMetadataName,
> = {
  flatEntities: Omit<
    MetadataUniversalFlatEntity<T>,
    ExtractUniversalForeignKeyAggregatorForMetadataName<T>
  >[];
  type: typeof WORKSPACE_MIGRATION_ACTION_TYPE.create;
  metadataName: T;
  // IDs to use when creating the entities (for API metadata), keyed by universal identifier.
  // A new UUID is generated for every entity without one.
  idByUniversalIdentifier?: Record<string, string>;
};
