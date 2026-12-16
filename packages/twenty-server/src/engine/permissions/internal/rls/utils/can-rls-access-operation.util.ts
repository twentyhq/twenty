/* @license Enterprise */

import {
  canAccessThroughAllRecordsPermission,
  canAccessThroughRlsPermission,
} from 'twenty-shared/utils';

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';

export const canRlsAccessOperation = ({
  computedRecordPermissions,
  flatObjectMetadata,
  operationType,
}: PermissionsObjectAccessRequest): boolean => {
  const objectRecordsPermissions =
    computedRecordPermissions.objects[flatObjectMetadata.id];

  return (
    !canAccessThroughAllRecordsPermission({
      objectRecordsPermissions,
      operationType,
    }) &&
    canAccessThroughRlsPermission({
      rowLevelRecordsPermissions:
        objectRecordsPermissions?.rowLevelRecordsPermissions,
      operationType,
    })
  );
};
