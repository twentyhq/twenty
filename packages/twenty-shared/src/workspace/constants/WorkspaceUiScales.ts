import { UI_SCALE_PERCENTAGE_RANGE } from '@/workspace/constants/UiScalePercentageRange';
import { type WorkspaceUiScale } from '@/workspace/types/WorkspaceUiScale';

export const WORKSPACE_UI_SCALES: readonly WorkspaceUiScale[] = [
  'Smaller',
  'Normal',
  'Large',
  'Larger',
  ...Array.from(
    {
      length: UI_SCALE_PERCENTAGE_RANGE.max - UI_SCALE_PERCENTAGE_RANGE.min + 1,
    },
    (_, index): WorkspaceUiScale => `${UI_SCALE_PERCENTAGE_RANGE.min + index}`,
  ),
];
