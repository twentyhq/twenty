import { type Session } from '../types/Session';
import { i18n } from '../shared/i18n';
import { tokenResponseSchema } from '../validation-schemas/tokenResponseSchema';
import { requestJson } from './requestJson';

export const requestTokens = async ({
  issuer,
  clientId,
  tokenEndpoint,
  revocationEndpoint,
  parameters,
}: {
  issuer: string;
  clientId: string;
  tokenEndpoint: string;
  revocationEndpoint: string | null;
  parameters: Record<string, string>;
}): Promise<Session> => {
  const parsedTokens = tokenResponseSchema.safeParse(
    await requestJson<unknown>(tokenEndpoint, {
      method: 'POST',
      body: new URLSearchParams({ ...parameters, client_id: clientId }),
    }),
  );

  if (!parsedTokens.success) {
    throw new Error(i18n._('Twenty returned an invalid sign-in response.'), {
      cause: parsedTokens.error,
    });
  }

  const tokens = parsedTokens.data;

  return {
    issuer,
    clientId,
    tokenEndpoint,
    revocationEndpoint,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: Date.now() + tokens.expires_in * 1000,
  };
};
