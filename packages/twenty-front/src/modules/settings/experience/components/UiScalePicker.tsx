import { useLingui } from '@lingui/react/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { IconTextSize } from 'twenty-ui/icon';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { UiScaleSlider } from '@/settings/components/UiScaleSlider';
import { getEffectiveUiScalePercentage } from '@/ui/theme/utils/getEffectiveUiScalePercentage';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useUiScale } from '@/workspace-member/hooks/useUiScale';

export const UiScalePicker = () => {
  const { t } = useLingui();
  const { uiScaleStep, setUiScaleStep } = useUiScale();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const workspaceUiScale = currentWorkspace?.uiScale;
  const isFollowingWorkspace = uiScaleStep === 'Default';

  const percentage = getEffectiveUiScalePercentage({
    memberUiScale: uiScaleStep,
    workspaceUiScale,
  });
  const workspacePercentage = getEffectiveUiScalePercentage({
    memberUiScale: doNotTranslate('Default'),
    workspaceUiScale,
  });

  return (
    <SettingsOptionCardContentSelect
      Icon={IconTextSize}
      title={t`Scale`}
      description={
        isFollowingWorkspace
          ? t`Workspace default, ${workspacePercentage}%`
          : t`${percentage}%, workspace default is ${workspacePercentage}%`
      }
    >
      <UiScaleSlider
        percentage={percentage}
        shouldPreviewOnPage
        onPercentageChange={(newPercentage) =>
          void setUiScaleStep(`${newPercentage}`)
        }
        defaultScale={{
          percentage: workspacePercentage,
          isSelected: isFollowingWorkspace,
          resetLabel: t`Reset to workspace default`,
          onReset: () => void setUiScaleStep(doNotTranslate('Default')),
        }}
      />
    </SettingsOptionCardContentSelect>
  );
};
