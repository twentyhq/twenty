import { type IngestMessageAttachment } from 'twenty-sdk/logic-function';

export type MessengerMessageAttachments = {
  messageExternalId: string;
  attachments: IngestMessageAttachment[];
};
