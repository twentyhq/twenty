import { useLingui } from '@lingui/react/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { IconSettings } from 'twenty-ui/icon';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { UiScaleDropdown } from '@/settings/components/UiScaleDropdown';
import { getEffectiveUiScalePercentage } from '@/ui/theme/utils/getEffectiveUiScalePercentage';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useUiScale } from '@/workspace-member/hooks/useUiScale';

export const UiScalePicker = () => {
  const { t } = useLingui();
  const { uiScaleStep, setUiScaleStep } = useUiScale();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const workspaceUiScale = currentWorkspace?.uiScale;
  const isFollowingWorkspace = uiScaleStep === 'Default';

  return (
    <UiScaleDropdown
      dropdownId="ui-scale-picker"
      percentage={getEffectiveUiScalePercentage({
        memberUiScale: uiScaleStep,
        workspaceUiScale,
      })}
      shouldPreviewOnPage
      onPercentageChange={(percentage) => void setUiScaleStep(`${percentage}`)}
      defaultOption={{
        label: t`Workspace default`,
        Icon: IconSettings,
        percentage: getEffectiveUiScalePercentage({
          memberUiScale: doNotTranslate('Default'),
          workspaceUiScale,
        }),
        isSelected: isFollowingWorkspace,
        isInherited: isFollowingWorkspace,
        onSelect: () => void setUiScaleStep(doNotTranslate('Default')),
      }}
    />
  );
};
