import { type IngestMessageAttachment } from 'twenty-sdk/logic-function';

export type InstagramMessageAttachments = {
  messageExternalId: string;
  attachments: IngestMessageAttachment[];
};
