import { type ProtocolFormValues } from '@/settings/accounts/types/ProtocolFormValues';
import { type AccountType } from 'twenty-shared/constants';
import { EmailConnectionSecurity } from '~/generated-metadata/graphql';

export const DEFAULT_PROTOCOL_FORM_VALUES: Record<
  AccountType,
  ProtocolFormValues
> = {
  IMAP: {
    host: '',
    port: 993,
    password: '',
    connectionSecurity: EmailConnectionSecurity.SSL_TLS,
  },
  SMTP: {
    host: '',
    username: '',
    port: 587,
    password: '',
    connectionSecurity: EmailConnectionSecurity.STARTTLS,
  },
  CALDAV: {
    host: '',
    port: 443,
    password: '',
    connectionSecurity: EmailConnectionSecurity.SSL_TLS,
  },
};
