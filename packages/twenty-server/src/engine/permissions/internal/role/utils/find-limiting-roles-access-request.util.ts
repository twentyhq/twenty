/* @license Enterprise */

import { isNonEmptyArray } from 'twenty-shared/utils';

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { computePermissionIntersection } from 'src/engine/permissions/internal/role/utils/compute-permission-intersection.util';
import { getLimitingRolesRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-limiting-roles-records-permissions.util';

// The same question asked of the limiting roles alone. Undefined when nothing limits the main principal
export const findLimitingRolesAccessRequest = <
  TRequest extends PermissionsObjectAccessRequest,
>(
  request: TRequest,
): TRequest | undefined => {
  const limitingRolesRecordsPermissions =
    getLimitingRolesRecordsPermissions(request);
  const objectMetadataId = request.flatObjectMetadata.id;

  return isNonEmptyArray(limitingRolesRecordsPermissions)
    ? {
        ...request,
        computedRecordPermissions: computePermissionIntersection(
          limitingRolesRecordsPermissions.map((recordsPermissions) => ({
            ...NO_ROLE_RECORDS_PERMISSIONS,
            objects: {
              [objectMetadataId]: recordsPermissions?.objects[objectMetadataId],
            },
          })),
        ),
        // Access groups are computed for the members holding a role, not for those it limits
        principalsAccessGroupCompactIds: undefined,
      }
    : undefined;
};
