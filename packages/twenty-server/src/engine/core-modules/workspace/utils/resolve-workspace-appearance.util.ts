import {
  DEFAULT_WORKSPACE_ACCENT_COLOR,
  DEFAULT_WORKSPACE_UI_SCALE,
  type WorkspaceAccentColor,
  type WorkspaceUiScale,
} from 'twenty-shared/workspace';

import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

export const resolveWorkspaceAppearance = (
  workspace: Partial<Pick<WorkspaceEntity, 'accentColor' | 'uiScale'>>,
): { accentColor: WorkspaceAccentColor; uiScale: WorkspaceUiScale } => ({
  accentColor: workspace.accentColor ?? DEFAULT_WORKSPACE_ACCENT_COLOR,
  uiScale: workspace.uiScale ?? DEFAULT_WORKSPACE_UI_SCALE,
});
