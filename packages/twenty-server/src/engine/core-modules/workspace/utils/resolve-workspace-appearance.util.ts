import {
  DEFAULT_WORKSPACE_ACCENT_COLOR,
  DEFAULT_WORKSPACE_UI_SCALE,
  type WorkspaceAccentColor,
  type WorkspaceUiScale,
} from 'twenty-shared/workspace';

import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

export const resolveWorkspaceAppearance = ({
  workspace,
  isWorkspaceAppearanceEnabled,
}: {
  workspace: Partial<Pick<WorkspaceEntity, 'accentColor' | 'uiScale'>>;
  isWorkspaceAppearanceEnabled: boolean;
}): { accentColor: WorkspaceAccentColor; uiScale: WorkspaceUiScale } => {
  if (!isWorkspaceAppearanceEnabled) {
    return {
      accentColor: DEFAULT_WORKSPACE_ACCENT_COLOR,
      uiScale: DEFAULT_WORKSPACE_UI_SCALE,
    };
  }

  return {
    accentColor: workspace.accentColor ?? DEFAULT_WORKSPACE_ACCENT_COLOR,
    uiScale: workspace.uiScale ?? DEFAULT_WORKSPACE_UI_SCALE,
  };
};
