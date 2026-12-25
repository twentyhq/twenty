import { type NAMED_UI_SCALE_PERCENTAGES } from '@/workspace/constants/NamedUiScalePercentages';

export type WorkspaceUiScale =
  | keyof typeof NAMED_UI_SCALE_PERCENTAGES
  | `${number}`;
