export type ChipInputKeyDownResult =
  | { isHandled: false }
  | { isHandled: true; focusChipKey: string | null };
