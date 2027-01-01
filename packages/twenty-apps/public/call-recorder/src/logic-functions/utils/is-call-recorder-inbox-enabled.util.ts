import { CALL_RECORDER_INBOX_ENABLED_ENV_VAR_NAME } from 'src/logic-functions/constants/call-recorder-inbox-enabled-env-var-name';
import { getBooleanApplicationVariableValue } from 'src/logic-functions/utils/get-boolean-application-variable-value.util';

export const isCallRecorderInboxEnabled = (): boolean =>
  getBooleanApplicationVariableValue({
    applicationVariableName: CALL_RECORDER_INBOX_ENABLED_ENV_VAR_NAME,
    defaultValue: true,
  });
