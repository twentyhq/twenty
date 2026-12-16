import { type UnipileMessageAttachment } from 'src/unipile/types/unipile-message-attachment.type';

export const MESSENGER_ATTACHMENT_MAX_SIZE_BYTES = 25 * 1024 * 1024;

export const MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS = 10 * 1000;

export const MESSENGER_IMPORTED_ATTACHMENT_TYPES: UnipileMessageAttachment['type'][] =
  ['img', 'video', 'audio', 'file'];

export const MESSENGER_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES =
  MESSENGER_ATTACHMENT_MAX_SIZE_BYTES;

export const MESSENGER_AVATAR_MAX_SIZE_BYTES = 5 * 1024 * 1024;

export const MESSENGER_AVATAR_REQUEST_TIMEOUT_MILLISECONDS = 10_000;

// Unipile allows 100 Messenger attachment downloads a day, the rest is kept for live messages
export const MESSENGER_HISTORY_ATTACHMENT_DOWNLOADS_PER_WINDOW = 90;

export const MESSENGER_ATTACHMENT_DOWNLOAD_WINDOW_MILLISECONDS =
  24 * 60 * 60 * 1000;
