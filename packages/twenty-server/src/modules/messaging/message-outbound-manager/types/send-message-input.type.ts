import { type EmailingDomainHeader } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-header.type';

type EmailAddress = string | string[];

export type SendMessageInput = {
  body: string;
  subject: string;
  fromHandle?: string;
  to: EmailAddress;
  cc?: EmailAddress;
  bcc?: EmailAddress;
  html: string;
  attachments?: {
    filename: string;
    content: Buffer;
    contentType: string;
  }[];
  inReplyTo?: string;
  threadExternalId?: string;
  references?: string[];
  headers?: EmailingDomainHeader[];
};
