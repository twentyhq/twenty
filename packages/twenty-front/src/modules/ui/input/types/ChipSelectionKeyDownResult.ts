export type ChipSelectionKeyDownResult =
  | { isHandled: false }
  | { isHandled: true; focusIndex: number | null };
