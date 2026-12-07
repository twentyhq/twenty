export type ChipSelectionNavigationTarget =
  | { type: 'unchanged' }
  | { type: 'clear' }
  | { type: 'range'; anchorIndex: number; focusIndex: number };
