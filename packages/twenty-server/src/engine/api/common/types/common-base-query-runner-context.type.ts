import { type ExistingRecordsPreservationOnUpsert } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/existing-records-preservation-on-upsert.type';
import { type LabelMatchOnUpsert } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/label-match-on-upsert.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';

export type CommonBaseQueryRunnerContext = {
  authContext: WorkspaceAuthContext;
  flatObjectMetadata: FlatObjectMetadata;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  flatIndexMaps?: FlatEntityMaps<FlatIndexMetadata>;
  objectIdByNameSingular: Record<string, string>;
  transactionScope?: WorkspaceTransactionScope;
  nestedOperationDepth?: number;
  nestedCreateRecordsCounter?: { count: number };
  existingRecordsPreservationOnUpsert?: ExistingRecordsPreservationOnUpsert;
  labelMatchOnUpsert?: LabelMatchOnUpsert;
};
