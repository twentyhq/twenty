import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import {
  RECORD_FILTER_FIELD_PATH_FAILURE_REASON,
  type RecordFilterFieldPathFailureReason,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/constants/record-filter-field-path-failure-reason.constant';
import { resolveRecordFilterFieldPath } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/resolve-record-filter-field-path.util';

const getFieldPathFailureMessage = ({
  failureReason,
  fieldName,
  relationTargetFieldName,
  objectNameSingular,
}: {
  failureReason: RecordFilterFieldPathFailureReason;
  fieldName: string;
  relationTargetFieldName: string | undefined;
  objectNameSingular: string;
}): string => {
  switch (failureReason) {
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_FILTERED_OBJECT:
      return `field "${fieldName}" is not a field of ${objectNameSingular}.`;
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_A_TRAVERSABLE_RELATION:
      return `"${fieldName}" is not a relation a filter can follow to a related field: drop relationTargetFieldMetadataId.`;
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_RELATION_TARGET_OBJECT:
      return `relation target "${relationTargetFieldName}" is not a field of the records "${fieldName}" points to.`;
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.INACTIVE:
      return `"${fieldName}.${relationTargetFieldName}" is a deactivated field, which a filter cannot use.`;
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.ONE_TO_MANY_RELATION_COMPARED:
      return isDefined(relationTargetFieldName)
        ? `"${fieldName}.${relationTargetFieldName}" is a one-to-many relation, which a filter cannot compare: filter on a field of those related records instead.`
        : `"${fieldName}" is a one-to-many relation, which a filter cannot compare: set relationTargetFieldMetadataId to a field of the related records.`;
  }
};

export const getFindRecordsFilterFieldIssue = ({
  fieldMetadataId,
  relationTargetFieldMetadataId,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  fieldMetadataId: string;
  relationTargetFieldMetadataId?: string | null;
  flatObjectMetadata: Pick<
    FlatObjectMetadata,
    'universalIdentifier' | 'nameSingular'
  >;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): string | undefined => {
  const flatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: fieldMetadataId,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  if (!isDefined(flatFieldMetadata)) {
    return `field "${fieldMetadataId}" is not a field of ${flatObjectMetadata.nameSingular}.`;
  }

  const relationTargetFlatFieldMetadata = isDefined(
    relationTargetFieldMetadataId,
  )
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: relationTargetFieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      })
    : undefined;

  if (
    isDefined(relationTargetFieldMetadataId) &&
    !isDefined(relationTargetFlatFieldMetadata)
  ) {
    return `relation target "${relationTargetFieldMetadataId}" is not a field of the records "${flatFieldMetadata.name}" points to.`;
  }

  const fieldPath = resolveRecordFilterFieldPath({
    flatFieldMetadata,
    objectMetadataUniversalIdentifier: flatObjectMetadata.universalIdentifier,
    relationTargetFieldMetadataUniversalIdentifier:
      relationTargetFlatFieldMetadata?.universalIdentifier,
    flatFieldMetadataMaps,
  });

  return 'failureReason' in fieldPath
    ? getFieldPathFailureMessage({
        failureReason: fieldPath.failureReason,
        fieldName: flatFieldMetadata.name,
        relationTargetFieldName: relationTargetFlatFieldMetadata?.name,
        objectNameSingular: flatObjectMetadata.nameSingular,
      })
    : undefined;
};
