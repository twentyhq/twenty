import { type IconComponent } from 'twenty-ui/icon';

import { SettingsOptionCardContentSwitch } from 'src/front-components/components/SettingsOptionCardContentSwitch';
import { useMemberBooleanSetting } from 'src/front-components/hooks/use-member-boolean-setting';
import { DEFAULT_MEMBER_FOLLOW_UP_ACTIONS_ENABLED } from 'src/logic-functions/constants/default-member-follow-up-actions-enabled';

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
  const { isEnabled, handleChange } = useMemberBooleanSetting({
    variableKey,
    defaultValue: DEFAULT_MEMBER_FOLLOW_UP_ACTIONS_ENABLED,
  });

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
