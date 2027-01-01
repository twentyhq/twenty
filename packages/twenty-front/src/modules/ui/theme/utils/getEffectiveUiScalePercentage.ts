import {
  DEFAULT_WORKSPACE_UI_SCALE,
  getUiScalePercentage,
  isWorkspaceUiScale,
} from 'twenty-shared/workspace';

import { type UiScale } from '@/ui/theme/types/UiScale';

type GetEffectiveUiScalePercentageArgs = {
  memberUiScale: UiScale;
  workspaceUiScale: string | null | undefined;
};

export const getEffectiveUiScalePercentage = ({
  memberUiScale,
  workspaceUiScale,
}: GetEffectiveUiScalePercentageArgs): number =>
  getUiScalePercentage(
    [memberUiScale, workspaceUiScale].find(isWorkspaceUiScale) ??
      DEFAULT_WORKSPACE_UI_SCALE,
  );
