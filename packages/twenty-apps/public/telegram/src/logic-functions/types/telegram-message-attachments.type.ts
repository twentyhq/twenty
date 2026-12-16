import { type IngestMessageAttachment } from 'twenty-sdk/logic-function';

export type TelegramMessageAttachments = {
  messageExternalId: string;
  attachments: IngestMessageAttachment[];
};
