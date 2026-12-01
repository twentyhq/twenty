import { CREATE_ONE_TASK_TOOL_NAME } from 'src/constants/create-one-task-tool-name';
import { SEND_EMAIL_TOOL_NAME } from 'src/constants/send-email-tool-name';
import { CALL_RECORDER_MEMBER_FOLLOW_UP_EMAILS_ENABLED_ENV_VAR_NAME } from 'src/logic-functions/constants/call-recorder-member-follow-up-emails-enabled-env-var-name';
import { CALL_RECORDER_MEMBER_FOLLOW_UP_TASKS_ENABLED_ENV_VAR_NAME } from 'src/logic-functions/constants/call-recorder-member-follow-up-tasks-enabled-env-var-name';

// A tool with no setting here is proposed to every member who gets recaps.
export const MEMBER_FOLLOW_UP_SETTING_BY_TOOL_NAME: Partial<
  Record<string, string>
> = {
  [SEND_EMAIL_TOOL_NAME]:
    CALL_RECORDER_MEMBER_FOLLOW_UP_EMAILS_ENABLED_ENV_VAR_NAME,
  [CREATE_ONE_TASK_TOOL_NAME]:
    CALL_RECORDER_MEMBER_FOLLOW_UP_TASKS_ENABLED_ENV_VAR_NAME,
};
