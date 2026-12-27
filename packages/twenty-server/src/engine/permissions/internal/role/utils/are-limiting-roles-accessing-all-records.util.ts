/* @license Enterprise */

import { canAccessThroughAllRecordsPermission } from 'twenty-shared/utils';

import { type PermissionsAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { getLimitingRolesRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-limiting-roles-records-permissions.util';

export const areLimitingRolesAccessingAllRecords = ({
  principals,
  metadataMaps,
  flatObjectMetadata,
  operationType,
}: PermissionsAccessRequest): boolean =>
  getLimitingRolesRecordsPermissions({ principals, metadataMaps }).every(
    (recordsPermissions) =>
      canAccessThroughAllRecordsPermission({
        objectRecordsPermissions:
          recordsPermissions?.objects[flatObjectMetadata.id],
        operationType,
      }),
  );
