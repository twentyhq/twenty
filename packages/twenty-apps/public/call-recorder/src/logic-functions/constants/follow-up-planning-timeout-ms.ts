import { POST_CALL_RECORDING_TO_INBOX_TIMEOUT_SECONDS } from 'src/logic-functions/constants/post-call-recording-to-inbox-timeout-seconds';

export const FOLLOW_UP_PLANNING_TIMEOUT_MS =
  (POST_CALL_RECORDING_TO_INBOX_TIMEOUT_SECONDS * 1000) / 2;
