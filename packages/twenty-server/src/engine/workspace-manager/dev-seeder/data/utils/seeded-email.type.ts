import { type EmailBodyInput } from 'twenty-shared/utils';

export type SeededEmail = {
  to: string;
  cc?: string;
  subject: string;
  body: EmailBodyInput;
};
