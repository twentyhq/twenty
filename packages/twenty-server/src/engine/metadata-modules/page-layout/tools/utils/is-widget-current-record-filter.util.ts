import { ViewFilterOperand } from 'twenty-shared/types';
import {
  type getFieldWidgetRelationFilterPath,
  isCurrentRecordViewFilter,
  isDefined,
} from 'twenty-shared/utils';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';

export const isWidgetCurrentRecordFilter = ({
  filter,
  sourceField,
  nestedFieldMetadataId,
  viewObjectMetadataId,
  path,
}: {
  filter: Pick<
    FlatViewFilter,
    | 'deletedAt'
    | 'viewFilterGroupId'
    | 'operand'
    | 'fieldMetadataId'
    | 'relationTargetFieldMetadataId'
    | 'value'
  >;
  sourceField: Pick<
    FlatFieldMetadata,
    'relationTargetFieldMetadataId' | 'relationTargetObjectMetadataId'
  >;
  nestedFieldMetadataId?: string | null;
  viewObjectMetadataId: string;
  path: ReturnType<typeof getFieldWidgetRelationFilterPath>;
}) => {
  if (
    !isDefined(sourceField.relationTargetFieldMetadataId) ||
    isDefined(filter.deletedAt) ||
    isDefined(filter.viewFilterGroupId) ||
    filter.operand !== ViewFilterOperand.IS ||
    !isCurrentRecordViewFilter({
      value: filter.value,
      isExclusiveSelectionRequired: true,
    })
  ) {
    return false;
  }

  // Older widgets can show the junction rows directly.
  if (
    !isDefined(nestedFieldMetadataId) &&
    viewObjectMetadataId === sourceField.relationTargetObjectMetadataId &&
    !isDefined(filter.relationTargetFieldMetadataId) &&
    filter.fieldMetadataId === sourceField.relationTargetFieldMetadataId
  ) {
    return true;
  }
  return (
    viewObjectMetadataId === path.targetObjectMetadataId &&
    filter.fieldMetadataId === path.inverseFieldMetadataId &&
    (filter.relationTargetFieldMetadataId ===
      path.relationTargetFieldMetadataId ||
      (isDefined(path.relationTargetFieldMetadataId) &&
        !isDefined(nestedFieldMetadataId) &&
        filter.relationTargetFieldMetadataId ===
          sourceField.relationTargetFieldMetadataId))
  );
};
