import { type Session } from '../types/Session';
import { type TokenResponse } from '../types/TokenResponse';
import { requestJson } from './requestJson';

export const requestTokens = async ({
  issuer,
  clientId,
  tokenEndpoint,
  parameters,
}: {
  issuer: string;
  clientId: string;
  tokenEndpoint: string;
  parameters: Record<string, string>;
}): Promise<Session> => {
  const tokens = await requestJson<TokenResponse>(tokenEndpoint, {
    method: 'POST',
    body: new URLSearchParams({ ...parameters, client_id: clientId }),
  });

  return {
    issuer,
    clientId,
    tokenEndpoint,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: Date.now() + tokens.expires_in * 1000,
  };
};
