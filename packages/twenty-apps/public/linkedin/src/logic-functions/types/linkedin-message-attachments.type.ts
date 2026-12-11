import { type IngestMessageAttachment } from 'twenty-sdk/logic-function';

import { type LinkedinAttachmentFile } from 'src/logic-functions/types/linkedin-attachment-file.type';

export type LinkedinMessageAttachments = {
  messageExternalId: string;
  attachments: IngestMessageAttachment[];
  files: LinkedinAttachmentFile[];
};
