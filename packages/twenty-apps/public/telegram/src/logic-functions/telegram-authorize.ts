import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type AuthorizeConnectionPayload,
  type AuthorizeConnectionResult,
} from 'twenty-sdk/logic-function';

import { TELEGRAM_AUTHORIZE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { createUnipileHostedAuthLink } from 'src/unipile/utils/create-unipile-hosted-auth-link.util';

export const telegramAuthorizeHandler = async ({
  callbackUrl,
  reconnectingConnection,
}: AuthorizeConnectionPayload): Promise<AuthorizeConnectionResult> => ({
  authorizationUrl: await createUnipileHostedAuthLink({
    provider: 'telegram',
    callbackUrl,
    reconnectingAccountId: reconnectingConnection?.externalAccountId,
  }),
});

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_AUTHORIZE_UNIVERSAL_IDENTIFIER,
  name: 'telegram-authorize',
  description:
    'Creates the Unipile hosted page where the member links their Telegram account, by scanning a QR code from Telegram > Settings > Devices.',
  timeoutSeconds: 10,
  handler: telegramAuthorizeHandler,
});
