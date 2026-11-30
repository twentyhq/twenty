import { isUndefined } from '@sniptt/guards';

import { DEFAULT_MEMBER_FOLLOW_UP_ACTIONS_ENABLED } from 'src/logic-functions/constants/default-member-follow-up-actions-enabled';
import { MEMBER_FOLLOW_UP_SETTING_BY_TOOL_NAME } from 'src/logic-functions/constants/member-follow-up-setting-by-tool-name';
import { type MemberApplicationVariables } from 'src/logic-functions/types/member-application-variables.type';
import { parseBooleanApplicationVariableValue } from 'src/logic-functions/utils/parse-boolean-application-variable-value.util';

export const isFollowUpToolEnabledForMember = ({
  toolName,
  memberVariables,
}: {
  toolName: string;
  memberVariables: MemberApplicationVariables['variables'];
}): boolean => {
  const settingKey = MEMBER_FOLLOW_UP_SETTING_BY_TOOL_NAME[toolName];

  if (isUndefined(settingKey)) {
    return true;
  }

  return parseBooleanApplicationVariableValue({
    rawValue: memberVariables.find(({ key }) => key === settingKey)?.value,
    defaultValue: DEFAULT_MEMBER_FOLLOW_UP_ACTIONS_ENABLED,
  });
};
