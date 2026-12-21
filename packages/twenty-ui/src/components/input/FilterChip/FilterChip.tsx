import { FilterChipAction } from './internal/FilterChipAction';
import { FilterChipInput } from './internal/FilterChipInput';
import { FilterChipOperator } from './internal/FilterChipOperator';
import { FilterChipRoot } from './internal/FilterChipRoot';
import { FilterChipSegment } from './internal/FilterChipSegment';

const createFilterChip = () => ({
  Root: FilterChipRoot,
  Property: FilterChipSegment,
  Operator: FilterChipOperator,
  Value: FilterChipSegment,
  Input: FilterChipInput,
  Action: FilterChipAction,
});

export const FilterChip = /* @__PURE__ */ createFilterChip();
