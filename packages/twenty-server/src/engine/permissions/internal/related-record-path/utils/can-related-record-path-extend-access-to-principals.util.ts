/* @license Enterprise */

import {
  canAccessThroughAllRecordsPermission,
  canAccessThroughRlsPermission,
} from 'twenty-shared/utils';

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { canRelatedRecordPathExtendAccessToObject } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access-to-object.util';
import { findRelatedRecordPathsExtendingAccess } from 'src/engine/permissions/internal/related-record-path/utils/find-related-record-paths-extending-access.util';
import { areRecordIdsReadableByPrincipals } from 'src/engine/permissions/internal/role/utils/are-record-ids-readable-by-principals.util';

const areMainRolesGrantingDirectAccess = ({
  principals,
  metadataMaps,
  flatObjectMetadata,
  operationType,
}: Pick<
  PermissionsObjectAccessRequest,
  'principals' | 'metadataMaps' | 'flatObjectMetadata' | 'operationType'
>): boolean =>
  principals.mainPrincipal.roleIds.some((roleId) => {
    const objectRecordsPermissions =
      metadataMaps.rolesPermissions[roleId]?.objects[flatObjectMetadata.id];

    return (
      canAccessThroughAllRecordsPermission({
        objectRecordsPermissions,
        operationType,
      }) ||
      canAccessThroughRlsPermission({
        rowLevelRecordsPermissions:
          objectRecordsPermissions?.rowLevelRecordsPermissions,
        operationType,
      })
    );
  });

export const canRelatedRecordPathExtendAccessToPrincipals = ({
  request,
  visitedObjectMetadataIds = [],
}: {
  request: PermissionsObjectAccessRequest;
  visitedObjectMetadataIds?: string[];
}): boolean => {
  const nextVisitedObjectMetadataIds = [
    ...visitedObjectMetadataIds,
    request.flatObjectMetadata.id,
  ];

  return findRelatedRecordPathsExtendingAccess(request).some(
    ({ isInherent, sourceFlatObjectMetadata }) => {
      const sourceRequest = {
        ...request,
        flatObjectMetadata: sourceFlatObjectMetadata,
      };

      if (!canRelatedRecordPathExtendAccessToObject(sourceRequest)) {
        return false;
      }

      return (
        (areRecordIdsReadableByPrincipals(sourceRequest) &&
          areMainRolesGrantingDirectAccess(sourceRequest)) ||
        (isInherent &&
          !nextVisitedObjectMetadataIds.includes(sourceFlatObjectMetadata.id) &&
          canRelatedRecordPathExtendAccessToPrincipals({
            request: sourceRequest,
            visitedObjectMetadataIds: nextVisitedObjectMetadataIds,
          }))
      );
    },
  );
};
