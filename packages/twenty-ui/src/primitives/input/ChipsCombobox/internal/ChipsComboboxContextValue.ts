import { type KeyboardEvent, type RefObject } from 'react';

export type ChipsComboboxContextValue = {
  inputRef: RefObject<HTMLInputElement | null>;
  disabled: boolean;
  readOnly: boolean;
  selectedChipKeys: string[];
  selectChip: (chipKey: string) => void;
  toggleChipSelection: (chipKey: string) => void;
  extendChipSelectionTo: (chipKey: string) => void;
  clearChipSelection: () => void;
  removeChip: (chipKey: string) => void;
  handleInputKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
};
