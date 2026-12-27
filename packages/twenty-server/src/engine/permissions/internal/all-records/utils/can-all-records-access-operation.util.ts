/* @license Enterprise */

import { canAccessThroughAllRecordsPermission } from 'twenty-shared/utils';

import { type PermissionsAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';

export const canAllRecordsAccessOperation = ({
  computedRecordPermissions,
  flatObjectMetadata,
  operationType,
}: PermissionsAccessRequest): boolean =>
  canAccessThroughAllRecordsPermission({
    objectRecordsPermissions:
      computedRecordPermissions.objects[flatObjectMetadata.id],
    operationType,
  });
