import { ConnectedAccountProvider } from 'twenty-shared/types';

import { type ConnectedAccountScope } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { MEMBER_EMAIL_PROVIDERS } from 'src/engine/metadata-modules/connected-account/constants/member-email-providers.constant';

// Shared inboxes participate in conflict detection even when a user can send as one.
export const MEMBER_EMAIL_ACCOUNT_RULES: {
  providers: ConnectedAccountProvider[];
  scope?: ConnectedAccountScope;
}[] = [
  { providers: MEMBER_EMAIL_PROVIDERS, scope: 'USER' },
  { providers: [ConnectedAccountProvider.EMAIL_GROUP] },
];
