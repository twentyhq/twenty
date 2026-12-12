import { CALL_RECORDER_FOLLOW_UP_ACTIONS_ENABLED_ENV_VAR_NAME } from 'src/logic-functions/constants/call-recorder-follow-up-actions-enabled-env-var-name';
import { DEFAULT_CALL_RECORDER_FOLLOW_UP_ACTIONS_ENABLED } from 'src/logic-functions/constants/default-call-recorder-follow-up-actions-enabled';
import { getBooleanApplicationVariableValue } from 'src/logic-functions/utils/get-boolean-application-variable-value.util';

export const isCallRecorderFollowUpActionsEnabled = (): boolean =>
  getBooleanApplicationVariableValue({
    applicationVariableName:
      CALL_RECORDER_FOLLOW_UP_ACTIONS_ENABLED_ENV_VAR_NAME,
    defaultValue: DEFAULT_CALL_RECORDER_FOLLOW_UP_ACTIONS_ENABLED,
  });
