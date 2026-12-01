import { i18n } from '../shared/i18n';
import { type OAuthDiscovery } from '../types/OAuthDiscovery';
import { oauthDiscoverySchema } from '../validation-schemas/oauthDiscoverySchema';
import { requestJson } from './requestJson';

export const fetchOAuthDiscoveryOrThrow = async (
  issuer: string,
): Promise<OAuthDiscovery> => {
  const parsedDiscovery = oauthDiscoverySchema.safeParse(
    await requestJson<unknown>(
      `${issuer}/.well-known/oauth-authorization-server`,
    ),
  );

  if (!parsedDiscovery.success) {
    throw new Error(i18n._('Twenty returned an invalid OAuth configuration.'), {
      cause: parsedDiscovery.error,
    });
  }

  if (parsedDiscovery.data.issuer !== issuer) {
    throw new Error(i18n._('Twenty returned a different OAuth issuer.'));
  }

  return parsedDiscovery.data;
};
