import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';

export const isWorkspaceAppearanceShowing = ({
  workspace,
  appearance,
}: {
  workspace: WorkspaceAppearance | null | undefined;
  appearance: WorkspaceAppearance;
}) =>
  (!isDefined(appearance.accentColor) ||
    workspace?.accentColor === appearance.accentColor) &&
  (!isDefined(appearance.uiScale) || workspace?.uiScale === appearance.uiScale);
