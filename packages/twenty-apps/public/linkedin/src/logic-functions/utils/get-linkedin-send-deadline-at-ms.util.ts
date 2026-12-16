import { LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/linkedin-attachment-deadline-margin-milliseconds.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';

export const getLinkedinSendDeadlineAtMs = (): number =>
  Date.now() +
  LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
  LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
