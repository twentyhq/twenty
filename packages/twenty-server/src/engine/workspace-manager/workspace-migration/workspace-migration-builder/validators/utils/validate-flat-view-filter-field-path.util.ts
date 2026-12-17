import { msg, t } from '@lingui/core/macro';

import { ViewFilterExceptionCode } from 'src/engine/metadata-modules/view-filter/exceptions/view-filter.exception';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type UniversalFlatViewFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-filter.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import {
  RECORD_FILTER_FIELD_PATH_FAILURE_REASON,
  type RecordFilterFieldPathFailureReason,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/constants/record-filter-field-path-failure-reason.constant';
import { resolveRecordFilterFieldPath } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/resolve-record-filter-field-path.util';

const getFieldPathError = (
  failureReason: RecordFilterFieldPathFailureReason,
): FlatEntityValidationError<ViewFilterExceptionCode> => {
  switch (failureReason) {
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_FILTERED_OBJECT:
      return {
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
        message: t`The filtered field must belong to the view object`,
        userFriendlyMessage: msg`The field must belong to the object of the view`,
      };
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_A_TRAVERSABLE_RELATION:
      return {
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
        message: t`A filter can only use a related record field on a many-to-one or one-to-many relation field`,
        userFriendlyMessage: msg`Only a relation field can be filtered by a field of the related records`,
      };
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_RELATION_TARGET_OBJECT:
      return {
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
        message: t`The related record field must belong to the relation target object`,
        userFriendlyMessage: msg`The field must belong to the related object`,
      };
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.INACTIVE:
      return {
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
        message: t`The related record field must be active`,
        userFriendlyMessage: msg`Records cannot be filtered by a deactivated field`,
      };
    case RECORD_FILTER_FIELD_PATH_FAILURE_REASON.ONE_TO_MANY_RELATION_COMPARED:
      return {
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
        message: t`A filter cannot compare a one-to-many relation: filter on a field of the related records instead`,
        userFriendlyMessage: msg`A field linking to many records can only be filtered by a field of those records`,
      };
  }
};

export const validateFlatViewFilterFieldPath = ({
  flatViewFilter: { relationTargetFieldMetadataUniversalIdentifier },
  flatFieldMetadata,
  objectMetadataUniversalIdentifier,
  flatFieldMetadataMaps,
}: {
  flatViewFilter: Pick<
    UniversalFlatViewFilter,
    'relationTargetFieldMetadataUniversalIdentifier'
  >;
  flatFieldMetadata: UniversalFlatFieldMetadata;
  objectMetadataUniversalIdentifier: string;
  flatFieldMetadataMaps: AllUniversalFlatEntityMaps['flatFieldMetadataMaps'];
}): FlatEntityValidationError<ViewFilterExceptionCode>[] => {
  const fieldPath = resolveRecordFilterFieldPath({
    flatFieldMetadata,
    objectMetadataUniversalIdentifier,
    relationTargetFieldMetadataUniversalIdentifier,
    flatFieldMetadataMaps,
  });

  return 'failureReason' in fieldPath
    ? [getFieldPathError(fieldPath.failureReason)]
    : [];
};
