import { useLingui } from '@lingui/react/macro';
import {
  DEFAULT_WORKSPACE_UI_SCALE,
  isWorkspaceUiScale,
} from 'twenty-shared/workspace';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { Select } from '@/ui/input/components/Select';
import { useUiScaleSelectOptions } from '@/settings/hooks/useUiScaleSelectOptions';
import { type UiScale } from '@/ui/theme/types/UiScale';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useUiScale } from '@/workspace-member/hooks/useUiScale';

export const UiScalePicker = () => {
  const { t } = useLingui();
  const { uiScaleStep, setUiScaleStep } = useUiScale();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { memberScaleOptions, workspaceDefaultOption } =
    useUiScaleSelectOptions(
      isWorkspaceUiScale(currentWorkspace?.uiScale)
        ? currentWorkspace.uiScale
        : DEFAULT_WORKSPACE_UI_SCALE,
    );

  const handleChange = (step: UiScale) => {
    void setUiScaleStep(step);
  };

  return (
    <Select<UiScale>
      dropdownId="ui-scale-picker"
      ariaLabel={t`Scale`}
      dropdownWidthAuto
      fullWidth
      needIconCheck
      selectSizeVariant="small"
      value={uiScaleStep}
      pinnedOption={workspaceDefaultOption}
      options={memberScaleOptions}
      onChange={handleChange}
    />
  );
};
