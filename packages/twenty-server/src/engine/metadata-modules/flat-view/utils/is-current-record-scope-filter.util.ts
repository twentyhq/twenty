import { ViewFilterOperand } from 'twenty-shared/types';
import { isCurrentRecordViewFilter } from 'twenty-shared/utils';

import { type ViewFilterValue } from 'src/engine/metadata-modules/view-filter/types/view-filter-value.type';

export const isCurrentRecordScopeFilter = (filter: {
  operand: ViewFilterOperand;
  value: ViewFilterValue;
}) =>
  filter.operand === ViewFilterOperand.IS &&
  isCurrentRecordViewFilter({
    value: filter.value,
    isExclusiveSelectionRequired: true,
  });
