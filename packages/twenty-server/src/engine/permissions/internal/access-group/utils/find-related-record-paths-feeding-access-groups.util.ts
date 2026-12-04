/* @license Enterprise */

import { isNonEmptyArray } from 'twenty-shared/utils';

import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';
import { type RlsCache } from 'src/engine/permissions/internal/rls/types/rls-cache.type';
import { temporaryExcludePermissionStorageObject } from 'src/engine/permissions/utils/temporary-exclude-permission-storage-object.util';

export const findRelatedRecordPathsFeedingAccessGroups = ({
  rlsCache,
  resolvedRelatedRecordPaths,
  objectMetadataId,
  visitedObjectMetadataIds = [],
}: {
  rlsCache: Pick<RlsCache, 'objectMetadataIdsRestrictedByRlsRule'>;
  resolvedRelatedRecordPaths: ResolvedRelatedRecordPath[];
  objectMetadataId: string;
  visitedObjectMetadataIds?: string[];
}): ResolvedRelatedRecordPath[] => {
  const nextVisitedObjectMetadataIds = [
    ...visitedObjectMetadataIds,
    objectMetadataId,
  ];

  return resolvedRelatedRecordPaths.filter(
    ({ isInherent, sourceFlatObjectMetadata, targetObjectMetadataId }) =>
      targetObjectMetadataId === objectMetadataId &&
      !temporaryExcludePermissionStorageObject(sourceFlatObjectMetadata) &&
      (rlsCache.objectMetadataIdsRestrictedByRlsRule.has(
        sourceFlatObjectMetadata.id,
      ) ||
        (isInherent &&
          !nextVisitedObjectMetadataIds.includes(sourceFlatObjectMetadata.id) &&
          isNonEmptyArray(
            findRelatedRecordPathsFeedingAccessGroups({
              rlsCache,
              resolvedRelatedRecordPaths,
              objectMetadataId: sourceFlatObjectMetadata.id,
              visitedObjectMetadataIds: nextVisitedObjectMetadataIds,
            }),
          ))),
  );
};
