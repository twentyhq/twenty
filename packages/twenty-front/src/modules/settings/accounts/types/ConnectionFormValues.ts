import { type getConnectionImapSmtpCalDavSchema } from '@/settings/accounts/validation-schemas/connectionImapSmtpCalDav';
import { type z } from 'zod';

export type ConnectionFormValues = z.input<
  ReturnType<typeof getConnectionImapSmtpCalDavSchema>
>;
