import { GOOGLE_CHAT_ATTACHMENT_MAX_COUNT } from 'src/logic-functions/constants/google-chat-attachment-max-count';
import { GOOGLE_CHAT_ATTACHMENT_MAX_SIZE_BYTES } from 'src/logic-functions/constants/google-chat-attachment-max-size-bytes';
import { type GoogleChatRefusedFile } from 'src/logic-functions/types/google-chat-refused-file.type';

const MAX_SIZE_MEGABYTES = GOOGLE_CHAT_ATTACHMENT_MAX_SIZE_BYTES / 1024 ** 2;

export const GOOGLE_CHAT_REFUSED_FILE_REASON_TEXTS: Record<
  GoogleChatRefusedFile['reason'],
  string
> = {
  DRIVE_FILE:
    'Google Drive files cannot be read. Upload the file to the chat instead.',
  UNSUPPORTED_TYPE: 'only PDF, PNG, JPEG, GIF and WebP files can be read.',
  TOO_LARGE: `the file is larger than ${MAX_SIZE_MEGABYTES} MB.`,
  TOO_MANY: `only ${GOOGLE_CHAT_ATTACHMENT_MAX_COUNT} files can be read per message.`,
  UNREADABLE: 'the file could not be loaded. Try sending it again.',
};
