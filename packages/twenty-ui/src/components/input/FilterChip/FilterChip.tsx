import { LightButton } from '@ui/components/input/LightButton/LightButton';

import { FilterChipAction } from './internal/FilterChipAction';
import { FilterChipInput } from './internal/FilterChipInput';
import { FilterChipRoot } from './internal/FilterChipRoot';
import { FilterChipSegment } from './internal/FilterChipSegment';

const createFilterChip = () => ({
  Root: FilterChipRoot,
  Property: FilterChipSegment,
  Operator: LightButton,
  Value: FilterChipSegment,
  Input: FilterChipInput,
  Action: FilterChipAction,
});

export const FilterChip = /* @__PURE__ */ createFilterChip();
