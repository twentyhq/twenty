import { isNonEmptyString } from '@sniptt/guards';
import { type CreateAuthLinkData, UnipileHostedAuth } from '@unipile/sdk';
import { isDefined } from 'twenty-sdk/utils';

import { UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS } from 'src/unipile/constants/unipile-hosted-auth-link-ttl-milliseconds.constant';
import { type UnipileProvider } from 'src/unipile/types/unipile-provider.type';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';

const UNIPILE_NOT_FOUND_STATUS = 404;

export const createUnipileHostedAuthLink = async ({
  provider,
  callbackUrl,
  config,
  reconnectingAccountId,
}: {
  provider: Exclude<UnipileProvider, 'mock'>;
  callbackUrl: string;
  config?: NonNullable<CreateAuthLinkData['body']>['config'];
  reconnectingAccountId?: string | null;
}): Promise<string> => {
  const domain = process.env.UNIPILE_HOSTED_AUTH_DOMAIN;

  console.log(
    `[messenger] UNIPILE_HOSTED_AUTH_DOMAIN: ${isNonEmptyString(domain) ? domain : 'not set, using auth.unipile.com'}`,
  );

  const linkSettings = {
    // Unipile only adds back a separate `state` on success, so it stays in the URL to come back on failures too
    redirect_uri: callbackUrl,
    config,
    expires_on: new Date(
      Date.now() + UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS,
    ).toISOString(),
    ...(isNonEmptyString(domain) && { domain }),
  };

  const isReconnecting = isNonEmptyString(reconnectingAccountId);

  const { data, error, response } =
    await new UnipileHostedAuth().createAuthLink({
      ...getUnipileRequestOptions(),
      throwOnError: false,
      // Core refuses a reconnect that comes back with another account, so Unipile re-authenticates the same one
      body: isReconnecting
        ? { ...linkSettings, account_id: reconnectingAccountId }
        : { ...linkSettings, providers: [provider] },
    });

  if (isReconnecting && response.status === UNIPILE_NOT_FOUND_STATUS) {
    throw new Error(
      'The account of this connection no longer exists. Add a new connection instead of reconnecting this one.',
    );
  }

  if (isDefined(error) || !isDefined(data)) {
    throw new Error(
      `Unipile hosted auth link creation failed with ${response.status}: ${JSON.stringify(error)}`,
    );
  }

  return data.link;
};
