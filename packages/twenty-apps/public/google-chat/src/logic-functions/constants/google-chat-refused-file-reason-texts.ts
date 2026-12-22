import { type GoogleChatRefusedFile } from 'src/logic-functions/types/google-chat-refused-file.type';

export const GOOGLE_CHAT_REFUSED_FILE_REASON_TEXTS: Record<
  GoogleChatRefusedFile['reason'],
  string
> = {
  DRIVE_FILE:
    'Google Drive files cannot be read. Upload the file to the chat instead.',
  UNSUPPORTED_TYPE: 'only PDF, PNG, JPEG, GIF and WebP files can be read.',
  TOO_LARGE: 'the file is larger than 10 MB.',
  TOO_MANY: 'only 10 files can be read per message.',
  UNREADABLE: 'the file could not be loaded. Try sending it again.',
};
