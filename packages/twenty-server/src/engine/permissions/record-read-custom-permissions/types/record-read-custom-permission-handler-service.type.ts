import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { type ObjectRecord } from 'twenty-shared/types';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RecordReadRestrictions } from 'src/engine/permissions/types/record-read-restrictions.type';

export type RecordReadCustomPermissionRecordsInput = {
  records: ObjectRecord[];
  authContext: WorkspaceAuthContext;
  recordReadRestrictions: RecordReadRestrictions;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
};

export type RecordReadCustomPermissionEventsInput<
  TEvent extends ObjectRecordEvent,
> = {
  events: TEvent[];
  authContext: PermissionsAuthContext;
  permissionsPrincipals: PermissionsPrincipalsWithRolesContext;
  recordReadRestrictions: RecordReadRestrictions;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
};

export type RecordReadCustomPermissionHandlerService = {
  applyToRecords: (
    input: RecordReadCustomPermissionRecordsInput,
  ) => Promise<void>;
  applyToEvents: <TEvent extends ObjectRecordEvent>(
    input: RecordReadCustomPermissionEventsInput<TEvent>,
  ) => Promise<TEvent[]>;
};
