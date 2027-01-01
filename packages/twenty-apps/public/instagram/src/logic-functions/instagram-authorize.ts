import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type AuthorizeConnectionPayload,
  type AuthorizeConnectionResult,
} from 'twenty-sdk/logic-function';

import { INSTAGRAM_AUTHORIZE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { createUnipileHostedAuthLink } from 'src/unipile/utils/create-unipile-hosted-auth-link.util';

export const instagramAuthorizeHandler = async ({
  callbackUrl,
  reconnectingConnection,
}: AuthorizeConnectionPayload): Promise<AuthorizeConnectionResult> => ({
  authorizationUrl: await createUnipileHostedAuthLink({
    provider: 'instagram',
    callbackUrl,
    reconnectingAccountId: reconnectingConnection?.externalAccountId,
  }),
});

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_AUTHORIZE_UNIVERSAL_IDENTIFIER,
  name: 'instagram-authorize',
  description:
    'Creates a Unipile hosted auth link the member signs in to Instagram through.',
  timeoutSeconds: 10,
  handler: instagramAuthorizeHandler,
});
