/* @license Enterprise */

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { findRelatedRecordPathsFeedingAccessGroups } from 'src/engine/permissions/internal/access-group/utils/find-related-record-paths-feeding-access-groups.util';
import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';
import { type RolesRowLevelRulesSummary } from 'src/engine/permissions/internal/rls/types/roles-row-level-rules-summary.type';
import { temporaryExcludePermissionStorageObject } from 'src/engine/permissions/utils/temporary-exclude-permission-storage-object.util';

export const isObjectRestrictedByRecordAccessGroups = ({
  rolesRowLevelRulesSummary,
  flatObjectMetadataMaps,
  resolvedRelatedRecordPaths,
  objectMetadataId,
}: {
  rolesRowLevelRulesSummary: Pick<
    RolesRowLevelRulesSummary,
    'objectMetadataIdsRestrictedByRlsRule'
  >;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  resolvedRelatedRecordPaths: ResolvedRelatedRecordPath[];
  objectMetadataId: string;
}): boolean => {
  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: objectMetadataId,
    flatEntityMaps: flatObjectMetadataMaps,
  });

  return (
    isDefined(flatObjectMetadata) &&
    !temporaryExcludePermissionStorageObject(flatObjectMetadata) &&
    (rolesRowLevelRulesSummary.objectMetadataIdsRestrictedByRlsRule.has(
      objectMetadataId,
    ) ||
      isNonEmptyArray(
        findRelatedRecordPathsFeedingAccessGroups({
          rolesRowLevelRulesSummary,
          resolvedRelatedRecordPaths,
          objectMetadataId,
        }),
      ))
  );
};
