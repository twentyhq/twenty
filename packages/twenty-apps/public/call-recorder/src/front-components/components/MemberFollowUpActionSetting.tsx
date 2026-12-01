import { useState } from 'react';
import { type IconComponent } from 'twenty-ui/icon';

import { SettingsOptionCardContentSwitch } from 'src/front-components/components/SettingsOptionCardContentSwitch';
import { useAutosaveApplicationVariable } from 'src/front-components/hooks/use-autosave-application-variable';
import { getApplicationVariableValue } from 'src/front-components/utils/get-application-variable-value.util';
import { DEFAULT_MEMBER_FOLLOW_UP_ACTIONS_ENABLED } from 'src/logic-functions/constants/default-member-follow-up-actions-enabled';
import { parseBooleanApplicationVariableValue } from 'src/logic-functions/utils/parse-boolean-application-variable-value.util';

type MemberFollowUpActionSettingProps = {
  variableKey: string;
  Icon: IconComponent;
  title: string;
  description: string;
  disabled: boolean;
  divider?: boolean;
};

export const MemberFollowUpActionSetting = ({
  variableKey,
  Icon,
  title,
  description,
  disabled,
  divider,
}: MemberFollowUpActionSettingProps) => {
  const [isSavedEnabled, setIsSavedEnabled] = useState(() =>
    parseBooleanApplicationVariableValue({
      rawValue: getApplicationVariableValue(variableKey),
      defaultValue: DEFAULT_MEMBER_FOLLOW_UP_ACTIONS_ENABLED,
    }),
  );
  const [isEnabled, setIsEnabled] = useState(isSavedEnabled);
  const { saveImmediately } = useAutosaveApplicationVariable({
    variableKey,
    scope: 'USER',
    onSaveSuccess: (savedValue) => setIsSavedEnabled(savedValue === 'true'),
    onSaveError: () => setIsEnabled(isSavedEnabled),
  });

  const handleChange = (checked: boolean) => {
    setIsEnabled(checked);
    saveImmediately(checked ? 'true' : 'false');
  };

  return (
    <SettingsOptionCardContentSwitch
      Icon={Icon}
      title={title}
      description={description}
      divider={divider}
      disabled={disabled}
      checked={isEnabled}
      onChange={handleChange}
    />
  );
};
