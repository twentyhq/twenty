/* @license Enterprise */

import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import {
  type PermissionsMetadataMaps,
  type RowAccessEvaluationContext,
} from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { findRecordsMatchingRecordFilter } from 'src/engine/permissions/internal/rls/utils/find-records-matching-record-filter.util';
import { resolveRlsRuleRecordFilter } from 'src/engine/permissions/internal/rls/utils/resolve-rls-rule-record-filter.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';

export const validateRlsPredicatesForRecords = async <T extends ObjectRecord>({
  records,
  objectMetadata,
  principals,
  metadataMaps,
  computedRecordPermissions,
  findRelationJoinValues,
}: {
  records: T[];
  objectMetadata: FlatObjectMetadata;
  principals: PermissionsPrincipalsWithRolesContext;
  metadataMaps: PermissionsMetadataMaps;
  computedRecordPermissions: RoleRecordsPermissions;
  findRelationJoinValues: RowAccessEvaluationContext['findRelationJoinValues'];
}): Promise<void> => {
  const recordFilter = resolveRlsRuleRecordFilter({
    principals,
    metadataMaps,
    computedRecordPermissions,
    flatObjectMetadata: objectMetadata,
    operationType: 'create',
  });

  if (!isDefined(recordFilter)) {
    return;
  }

  // The id defaults in the database, and no record can point at a new one yet
  const recordsWithId = records.map((record) =>
    isDefined(record.id) ? record : { ...record, id: v4() },
  );

  const matchingRecords = await findRecordsMatchingRecordFilter({
    records: recordsWithId,
    recordFilter,
    flatObjectMetadata: objectMetadata,
    metadataMaps,
    findRelationJoinValues,
  });

  if (matchingRecords.length !== records.length) {
    throw new PermissionsException(
      'Record does not satisfy row-level security constraints of your current role',
      PermissionsExceptionCode.RLS_VALIDATION_FAILED,
    );
  }
};
