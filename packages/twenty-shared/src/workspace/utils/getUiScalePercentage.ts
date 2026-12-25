import { NAMED_UI_SCALE_PERCENTAGES } from '@/workspace/constants/NamedUiScalePercentages';
import { type WorkspaceUiScale } from '@/workspace/types/WorkspaceUiScale';

const isNamedUiScale = (
  uiScale: WorkspaceUiScale,
): uiScale is keyof typeof NAMED_UI_SCALE_PERCENTAGES =>
  uiScale in NAMED_UI_SCALE_PERCENTAGES;

export const getUiScalePercentage = (uiScale: WorkspaceUiScale): number =>
  isNamedUiScale(uiScale)
    ? NAMED_UI_SCALE_PERCENTAGES[uiScale]
    : Number(uiScale);
