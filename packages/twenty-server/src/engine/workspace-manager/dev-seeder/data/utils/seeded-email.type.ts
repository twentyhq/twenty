import { type EmailBodyBlock } from 'src/engine/core-modules/email/types/email-body-block.type';

export type SeededEmail = {
  to: string;
  cc?: string;
  subject: string;
  body: { blocks: EmailBodyBlock[] };
};
