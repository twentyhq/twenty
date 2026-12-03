import { ViewFilterOperand } from 'twenty-shared/types';
import { isCurrentRecordViewFilter, isDefined } from 'twenty-shared/utils';

import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';

export const isWidgetCurrentRecordFilter = ({
  filter,
  inverseFieldMetadataId,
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
  inverseFieldMetadataId: string;
}) => {
  if (
    isDefined(filter.deletedAt) ||
    isDefined(filter.viewFilterGroupId) ||
    filter.operand !== ViewFilterOperand.IS ||
    (filter.relationTargetFieldMetadataId ?? filter.fieldMetadataId) !==
      inverseFieldMetadataId
  ) {
    return false;
  }
  return isCurrentRecordViewFilter({
    value: filter.value,
    isExclusiveSelectionRequired: true,
  });
};
