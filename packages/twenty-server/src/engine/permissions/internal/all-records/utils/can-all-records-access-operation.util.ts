/* @license Enterprise */

import { canAccessThroughAllRecordsPermission } from 'twenty-shared/utils';

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';

export const canAllRecordsAccessOperation = ({
  computedRecordPermissions,
  flatObjectMetadata,
  operationType,
}: PermissionsObjectAccessRequest): boolean =>
  canAccessThroughAllRecordsPermission({
    objectRecordsPermissions:
      computedRecordPermissions.objects[flatObjectMetadata.id],
    operationType,
  });
