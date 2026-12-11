import { type IngestMessageAttachment } from 'twenty-sdk/logic-function';

import { type WhatsappAttachmentFile } from 'src/logic-functions/types/whatsapp-attachment-file.type';

export type WhatsappMessageAttachments = {
  messageExternalId: string;
  attachments: IngestMessageAttachment[];
  files: WhatsappAttachmentFile[];
};
