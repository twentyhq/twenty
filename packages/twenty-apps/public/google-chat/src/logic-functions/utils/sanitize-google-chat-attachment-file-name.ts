import { isNonEmptyString } from '@sniptt/guards';

import { GOOGLE_CHAT_ATTACHMENT_FILE_NAME_MAX_LENGTH } from 'src/logic-functions/constants/google-chat-attachment-file-name-max-length';

const FALLBACK_FILE_NAME = 'file';

// The name is chosen by the sender and ends up in prompts, replies and upload requests
export const sanitizeGoogleChatAttachmentFileName = (
  contentName: string | undefined,
): string => {
  const fileName = (contentName ?? '')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/[/\\`"<>[\]]/g, '_')
    .trim()
    .slice(0, GOOGLE_CHAT_ATTACHMENT_FILE_NAME_MAX_LENGTH);

  return isNonEmptyString(fileName.replace(/[._\s]/g, ''))
    ? fileName
    : FALLBACK_FILE_NAME;
};
