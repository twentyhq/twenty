export type ChipsComboboxKeyDownResult =
  | { isHandled: false }
  | { isHandled: true; focusChipKey: string | null };
