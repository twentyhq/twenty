import { isDefined } from 'twenty-shared/utils';
import { type WorkflowValidationIssueCode } from 'twenty-shared/workflow';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import {
  RECORD_FILTER_FIELD_PATH_FAILURE_REASON,
  type RecordFilterFieldPathFailureReason,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/constants/record-filter-field-path-failure-reason.constant';
import { resolveRecordFilterFieldPath } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/resolve-record-filter-field-path.util';

export type RecordFilterFieldIssue = {
  code: Extract<
    WorkflowValidationIssueCode,
    'FIELD_NOT_FOUND' | 'FIELD_REFERENCE_NOT_SUPPORTED'
  >;
  message: string;
  settingKey: 'fieldMetadataId' | 'relationTargetFieldMetadataId';
  suggestions?: string[];
};

const getFieldPathFailureIssue = ({
  failureReason,
  fieldName,
  relationTargetFieldName,
  objectNameSingular,
}: {
  failureReason: RecordFilterFieldPathFailureReason;
  fieldName: string;
  relationTargetFieldName: string | undefined;
  objectNameSingular: string;
}): RecordFilterFieldIssue => {
  switch (failureReason) {
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_FILTERED_OBJECT:
      return {
        code: 'FIELD_NOT_FOUND',
        message: `field "${fieldName}" is not a field of ${objectNameSingular}.`,
        settingKey: 'fieldMetadataId',
      };
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_A_TRAVERSABLE_RELATION:
      return {
        code: 'FIELD_REFERENCE_NOT_SUPPORTED',
        message: `"${fieldName}" is not a relation a filter can follow to a related field: drop relationTargetFieldMetadataId.`,
        settingKey: 'relationTargetFieldMetadataId',
      };
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_RELATION_TARGET_OBJECT:
      return {
        code: 'FIELD_NOT_FOUND',
        message: `relation target "${relationTargetFieldName}" is not a field of the records "${fieldName}" points to.`,
        settingKey: 'relationTargetFieldMetadataId',
      };
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.INACTIVE:
      return {
        code: 'FIELD_REFERENCE_NOT_SUPPORTED',
        message: `"${fieldName}.${relationTargetFieldName}" is a deactivated field, which a filter cannot use.`,
        settingKey: 'relationTargetFieldMetadataId',
      };
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.ONE_TO_MANY_RELATION_COMPARED:
      return isDefined(relationTargetFieldName)
        ? {
            code: 'FIELD_REFERENCE_NOT_SUPPORTED',
            message: `"${fieldName}.${relationTargetFieldName}" is a one-to-many relation, which a filter cannot compare: filter on a field of those related records instead.`,
            settingKey: 'relationTargetFieldMetadataId',
          }
        : {
            code: 'FIELD_REFERENCE_NOT_SUPPORTED',
            message: `"${fieldName}" is a one-to-many relation, which a filter cannot compare: set relationTargetFieldMetadataId to a field of the related records.`,
            settingKey: 'fieldMetadataId',
          };
  }
};

export const getRecordFilterFieldIssue = ({
  fieldMetadataId,
  relationTargetFieldMetadataId,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  fieldMetadataId: string;
  relationTargetFieldMetadataId?: string | null;
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): RecordFilterFieldIssue | undefined => {
  const flatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: fieldMetadataId,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  if (!isDefined(flatFieldMetadata)) {
    const fieldIdOfSameName = buildFieldMapsFromFlatObjectMetadata(
      flatFieldMetadataMaps,
      flatObjectMetadata,
    ).fieldIdByName[fieldMetadataId];

    return {
      code: 'FIELD_NOT_FOUND',
      message: isDefined(fieldIdOfSameName)
        ? `"${fieldMetadataId}" is a field name of ${flatObjectMetadata.nameSingular}, but fieldMetadataId takes the field's id.`
        : `field "${fieldMetadataId}" is not a field of ${flatObjectMetadata.nameSingular}.`,
      settingKey: 'fieldMetadataId',
      suggestions: isDefined(fieldIdOfSameName)
        ? [fieldIdOfSameName]
        : undefined,
    };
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
    return {
      code: 'FIELD_NOT_FOUND',
      message: `relation target "${relationTargetFieldMetadataId}" is not a field of the records "${flatFieldMetadata.name}" points to.`,
      settingKey: 'relationTargetFieldMetadataId',
    };
  }

  const fieldPath = resolveRecordFilterFieldPath({
    flatFieldMetadata,
    objectMetadataUniversalIdentifier: flatObjectMetadata.universalIdentifier,
    relationTargetFieldMetadataUniversalIdentifier:
      relationTargetFlatFieldMetadata?.universalIdentifier,
    flatFieldMetadataMaps,
  });

  return 'failureReason' in fieldPath
    ? getFieldPathFailureIssue({
        failureReason: fieldPath.failureReason,
        fieldName: flatFieldMetadata.name,
        relationTargetFieldName: relationTargetFlatFieldMetadata?.name,
        objectNameSingular: flatObjectMetadata.nameSingular,
      })
    : undefined;
};
