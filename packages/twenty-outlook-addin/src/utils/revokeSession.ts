import { isDefined } from 'twenty-shared/utils';

import { type Session } from '../types/Session';
import { fetchOAuthDiscoveryOrThrow } from './fetchOAuthDiscoveryOrThrow';
import { requestJson } from './requestJson';

export const revokeSession = async (session: Session): Promise<void> => {
  const { revocation_endpoint: revocationEndpoint } =
    await fetchOAuthDiscoveryOrThrow(session.issuer);

  if (!isDefined(revocationEndpoint)) {
    return;
  }

  await requestJson(revocationEndpoint, {
    method: 'POST',
    body: new URLSearchParams({
      token: session.refreshToken,
      token_type_hint: 'refresh_token',
      client_id: session.clientId,
    }),
  });
};
