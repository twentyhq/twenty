import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type AuthorizeConnectionPayload,
  type AuthorizeConnectionResult,
} from 'twenty-sdk/logic-function';

import { MESSENGER_AUTHORIZE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { createUnipileHostedAuthLink } from 'src/unipile/utils/create-unipile-hosted-auth-link.util';

export const messengerAuthorizeHandler = async ({
  callbackUrl,
  reconnectingConnection,
}: AuthorizeConnectionPayload): Promise<AuthorizeConnectionResult> => ({
  authorizationUrl: await createUnipileHostedAuthLink({
    provider: 'facebook',
    callbackUrl,
    reconnectingAccountId: reconnectingConnection?.externalAccountId,
    // Page inboxes are answered as the Page, not as the member
    config: { facebook: { products: ['messaging'] } },
  }),
});

export default defineLogicFunction({
  universalIdentifier: MESSENGER_AUTHORIZE_UNIVERSAL_IDENTIFIER,
  name: 'messenger-authorize',
  description:
    'Creates a Unipile hosted auth link the member signs in to Messenger through.',
  timeoutSeconds: 10,
  handler: messengerAuthorizeHandler,
});
