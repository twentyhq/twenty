import { type EmailContact } from './OpenEmail';

export type ComposeDraft = {
  subject: string;
  to: EmailContact[];
  cc: EmailContact[];
  bcc: EmailContact[];
};
