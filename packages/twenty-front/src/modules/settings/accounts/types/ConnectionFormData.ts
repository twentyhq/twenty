import { type getConnectionImapSmtpCalDavSchema } from '@/settings/accounts/validation-schemas/connectionImapSmtpCalDav';
import { type z } from 'zod';

export type ConnectionFormData = z.output<
  ReturnType<typeof getConnectionImapSmtpCalDavSchema>
>;
