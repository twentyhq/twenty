/* @license Enterprise */

import {
  type ObjectRecordsOperationType,
  type RowLevelRecordsPermissions,
} from 'twenty-shared/types';
import {
  canAccessThroughAllRecordsPermission,
  canRlsRuleAccessOperation,
  isDefined,
} from 'twenty-shared/utils';

import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

// undefined when RLS does not decide: no rule on the object, or all records are accessible
export const findRlsRulesAccessingOperation = ({
  computedRecordPermissions,
  objectMetadataId,
  operationType,
}: {
  computedRecordPermissions: RoleRecordsPermissions;
  objectMetadataId: string;
  operationType: ObjectRecordsOperationType;
}): RowLevelRecordsPermissions[] | undefined => {
  const objectRecordsPermissions =
    computedRecordPermissions.objects[objectMetadataId];

  if (
    !isDefined(objectRecordsPermissions?.rowLevelRecordsPermissions) ||
    canAccessThroughAllRecordsPermission({
      objectRecordsPermissions,
      operationType,
    })
  ) {
    return undefined;
  }

  return objectRecordsPermissions.rowLevelRecordsPermissions.filter((rule) =>
    canRlsRuleAccessOperation({ rule, operationType }),
  );
};
