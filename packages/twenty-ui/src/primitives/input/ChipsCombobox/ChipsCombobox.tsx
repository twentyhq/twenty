import { ChipsComboboxChip } from './internal/ChipsComboboxChip';
import { ChipsComboboxInput } from './internal/ChipsComboboxInput';
import { ChipsComboboxRoot } from './internal/ChipsComboboxRoot';

const createChipsCombobox = () => ({
  Root: ChipsComboboxRoot,
  Chip: ChipsComboboxChip,
  Input: ChipsComboboxInput,
});

export const ChipsCombobox = /* @__PURE__ */ createChipsCombobox();
