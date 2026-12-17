import { isNonEmptyString } from '@sniptt/guards';
import { type CreateAuthLinkData, UnipileHostedAuth } from '@unipile/sdk';

import { UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS } from 'src/unipile/constants/unipile-hosted-auth-link-ttl-milliseconds.constant';
import { type UnipileProvider } from 'src/unipile/types/unipile-provider.type';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';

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
  const linkSettings = {
    // Unipile only adds back a separate `state` on success, so it stays in the URL to come back on failures too
    redirect_uri: callbackUrl,
    config,
    expires_on: new Date(
      Date.now() + UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS,
    ).toISOString(),
    ...(isNonEmptyString(domain) && { domain }),
  };

  const { data } = await new UnipileHostedAuth().createAuthLink({
    ...getUnipileRequestOptions(),
    // Core refuses a reconnect that comes back with another account, so Unipile re-authenticates the same one
    body: isNonEmptyString(reconnectingAccountId)
      ? { ...linkSettings, account_id: reconnectingAccountId }
      : { ...linkSettings, providers: [provider] },
  });

  return data.link;
};
