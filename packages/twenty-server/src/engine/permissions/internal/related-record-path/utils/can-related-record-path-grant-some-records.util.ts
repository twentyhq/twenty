/* @license Enterprise */

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { canRelatedRecordPathExtendAccessToObject } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access-to-object.util';
import { findRelatedRecordPathsExtendingAccess } from 'src/engine/permissions/internal/related-record-path/utils/find-related-record-paths-extending-access.util';

export const canRelatedRecordPathGrantSomeRecords = async ({
  request,
  canAccessSourceRecords,
  visitedObjectMetadataIds = new Set(),
}: {
  request: PermissionsObjectAccessRequest;
  canAccessSourceRecords: (args: {
    request: PermissionsObjectAccessRequest;
    shouldFollowRelatedRecordPaths: boolean;
    visitedObjectMetadataIds: Set<string>;
  }) => Promise<boolean>;
  visitedObjectMetadataIds?: Set<string>;
}): Promise<boolean> => {
  const nextVisitedObjectMetadataIds = new Set([
    ...visitedObjectMetadataIds,
    request.flatObjectMetadata.id,
  ]);

  for (const {
    isInherent,
    sourceFlatObjectMetadata,
  } of findRelatedRecordPathsExtendingAccess(request)) {
    const sourceRequest = {
      ...request,
      flatObjectMetadata: sourceFlatObjectMetadata,
    };

    if (!canRelatedRecordPathExtendAccessToObject(sourceRequest)) {
      continue;
    }

    if (
      await canAccessSourceRecords({
        request: sourceRequest,
        shouldFollowRelatedRecordPaths:
          isInherent &&
          !nextVisitedObjectMetadataIds.has(sourceFlatObjectMetadata.id),
        visitedObjectMetadataIds: nextVisitedObjectMetadataIds,
      })
    ) {
      return true;
    }
  }

  return false;
};
