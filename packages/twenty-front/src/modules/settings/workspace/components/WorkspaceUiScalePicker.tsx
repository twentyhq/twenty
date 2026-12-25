import { useLingui } from '@lingui/react/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  DEFAULT_WORKSPACE_UI_SCALE,
  getUiScalePercentage,
} from 'twenty-shared/workspace';
import { IconTextSize } from 'twenty-ui/icon';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { UiScaleSlider } from '@/settings/components/UiScaleSlider';
import { useOptimisticWorkspaceUpdate } from '@/settings/workspace/hooks/useOptimisticWorkspaceUpdate';
import { getEffectiveUiScalePercentage } from '@/ui/theme/utils/getEffectiveUiScalePercentage';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useUiScale } from '@/workspace-member/hooks/useUiScale';

export const WorkspaceUiScalePicker = () => {
  const { t } = useLingui();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateWorkspaceOptimistically } = useOptimisticWorkspaceUpdate();
  const { uiScaleStep } = useUiScale();

  const percentage = getEffectiveUiScalePercentage({
    memberUiScale: doNotTranslate('Default'),
    workspaceUiScale: currentWorkspace?.uiScale,
  });
  const defaultPercentage = getUiScalePercentage(DEFAULT_WORKSPACE_UI_SCALE);

  return (
    <SettingsOptionCardContentSelect
      Icon={IconTextSize}
      title={t`Scale`}
      description={t`${percentage}% for members who have not picked their own`}
    >
      <UiScaleSlider
        percentage={percentage}
        shouldPreviewOnPage={uiScaleStep === 'Default'}
        onPercentageChange={(newPercentage) =>
          void updateWorkspaceOptimistically({ uiScale: `${newPercentage}` })
        }
        defaultScale={{
          percentage: defaultPercentage,
          isSelected: percentage === defaultPercentage,
          resetLabel: t`Reset to default`,
          onReset: () =>
            void updateWorkspaceOptimistically({
              uiScale: DEFAULT_WORKSPACE_UI_SCALE,
            }),
        }}
      />
    </SettingsOptionCardContentSelect>
  );
};
