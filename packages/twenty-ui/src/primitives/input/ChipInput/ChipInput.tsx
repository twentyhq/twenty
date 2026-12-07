import { ChipInputChip } from './internal/ChipInputChip';
import { ChipInputInput } from './internal/ChipInputInput';
import { ChipInputRoot } from './internal/ChipInputRoot';

const createChipInput = () => ({
  Root: ChipInputRoot,
  Chip: ChipInputChip,
  Input: ChipInputInput,
});

export const ChipInput = /* @__PURE__ */ createChipInput();
