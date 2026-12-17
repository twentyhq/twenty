import { type UnipileMessageAttachment } from 'src/unipile/types/unipile-message-attachment.type';

export const INSTAGRAM_ATTACHMENT_MAX_SIZE_BYTES = 25 * 1024 * 1024;

export const INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS = 10 * 1000;

export const INSTAGRAM_IMPORTED_ATTACHMENT_TYPES: UnipileMessageAttachment['type'][] =
  ['img', 'video', 'audio', 'file'];

export const INSTAGRAM_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES =
  INSTAGRAM_ATTACHMENT_MAX_SIZE_BYTES;

export const INSTAGRAM_AVATAR_MAX_SIZE_BYTES = 5 * 1024 * 1024;

export const INSTAGRAM_AVATAR_REQUEST_TIMEOUT_MILLISECONDS = 10_000;
