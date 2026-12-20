import { ConnectedAccountProvider } from 'twenty-shared/types';

export const WORKSPACE_MEMBER_HANDLE_PROVIDERS = [
  ConnectedAccountProvider.GOOGLE,
  ConnectedAccountProvider.MICROSOFT,
  ConnectedAccountProvider.IMAP_SMTP_CALDAV,
] as const;
