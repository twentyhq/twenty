/* @license Enterprise */

import { isNonEmptyArray } from 'twenty-shared/utils';

import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';
import { type RolesRowLevelRulesSummary } from 'src/engine/permissions/internal/rls/types/roles-row-level-rules-summary.type';
import { temporaryExcludePermissionStorageObject } from 'src/engine/permissions/utils/temporary-exclude-permission-storage-object.util';

export const findRelatedRecordPathsFeedingAccessGroups = ({
  rolesRowLevelRulesSummary,
  resolvedRelatedRecordPaths,
  objectMetadataId,
  visitedObjectMetadataIds = [],
}: {
  rolesRowLevelRulesSummary: Pick<
    RolesRowLevelRulesSummary,
    'objectMetadataIdsRestrictedByRlsRule'
  >;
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
      (rolesRowLevelRulesSummary.objectMetadataIdsRestrictedByRlsRule.has(
        sourceFlatObjectMetadata.id,
      ) ||
        (isInherent &&
          !nextVisitedObjectMetadataIds.includes(sourceFlatObjectMetadata.id) &&
          isNonEmptyArray(
            findRelatedRecordPathsFeedingAccessGroups({
              rolesRowLevelRulesSummary,
              resolvedRelatedRecordPaths,
              objectMetadataId: sourceFlatObjectMetadata.id,
              visitedObjectMetadataIds: nextVisitedObjectMetadataIds,
            }),
          ))),
  );
};
