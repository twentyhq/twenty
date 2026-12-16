import {
  type FeatureFlagKey,
  type RecordShareAccessLevel,
  type ObjectRecordsOperationType,
} from 'twenty-shared/types';

import { type RlsWorkspaceMemberRelationValueMaps } from 'src/engine/permissions/internal/rls/types/rls-workspace-member-relation-value-maps.type';
import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatRelatedRecordPathMaps } from 'src/engine/metadata-modules/flat-related-record-path/types/flat-related-record-path-maps.type';
import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type PrivateRecordState } from 'src/engine/permissions/internal/private-record/types/private-record-state.type';
import { type RecordShareGrant } from 'src/engine/permissions/internal/record-share/types/record-share-grant.type';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';
import { type TemporaryChannelWriteAccess } from 'src/engine/permissions/channel-visibility/types/temporary-channel-write-access.type';
import { type RlsWorkspaceMemberPredicates } from 'src/engine/permissions/internal/rls/types/rls-workspace-member-predicates.type';

export type PermissionsMetadataMaps = {
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMaps;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  featureFlagsMap: Partial<Record<FeatureFlagKey, boolean>>;
  rolesPermissions: Record<string, RoleRecordsPermissions>;
  rlsWorkspaceMemberPredicates: RlsWorkspaceMemberPredicates;
  flatWorkspaceMemberMaps?: FlatWorkspaceMemberMaps;
  rlsWorkspaceMemberRelationValueMaps?: RlsWorkspaceMemberRelationValueMaps;
  flatRelatedRecordPathMaps?: FlatRelatedRecordPathMaps;
  // TODO(@charlesBochet): remove after 2026-12-27. Temporary channel write access for admins and API keys, only to unblock customers who reported broken links, merges and deletes
  temporaryChannelWriteAccess?: TemporaryChannelWriteAccess;
};

export type PermissionsRowAccessRequest = {
  principals: PermissionsPrincipalsWithRolesContext;
  metadataMaps: PermissionsMetadataMaps;
  computedRecordPermissions: RoleRecordsPermissions;
  flatObjectMetadata: FlatObjectMetadata;
  operationType: ObjectRecordsOperationType;
  hypotheticalRecordShareAccessLevel?: RecordShareAccessLevel;
};

export type PermissionsObjectAccessRequest = Pick<
  PermissionsRowAccessRequest,
  | 'principals'
  | 'metadataMaps'
  | 'computedRecordPermissions'
  | 'flatObjectMetadata'
  | 'operationType'
>;

export type RowAccessRecord = { id: string } & Record<string, unknown>;

export type RowAccessEvaluationContext = {
  shouldIgnoreSoftDeleteDefaultFilter: boolean;
  fetchRecordShares: (args: {
    objectMetadataId: string;
    recordIds: string[];
  }) => Promise<RecordShareGrant[]>;
  findPrivateRecordStates: (args: {
    objectMetadataId: string;
    recordIds: string[];
  }) => Promise<Map<string, PrivateRecordState>>;
  findRelationJoinValues: (args: {
    targetFlatObjectMetadata: FlatObjectMetadata;
    targetColumnName: string;
    tableAlias: string;
    sqlCondition: SQLCondition | null;
    joinValues: string[];
  }) => Promise<string[]>;
};

export type PermissionsRowAccessEvaluationRequest =
  PermissionsRowAccessRequest & {
    records: RowAccessRecord[];
    context: RowAccessEvaluationContext;
  };

export type PermissionsRowAccessSqlRequest = PermissionsRowAccessRequest & {
  recordShareTableExpression: string;
  tableAlias: string;
  principalsAccessGroupCompactIds?: number[];
  principalsRelatedRecordPathAccessGroupCompactIds?: number[];
};
