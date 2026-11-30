import { i18n } from '../shared/i18n';
import { type OAuthDiscovery } from '../types/OAuthDiscovery';
import { requestJson } from './requestJson';

export const fetchOAuthDiscoveryOrThrow = async (
  issuer: string,
): Promise<OAuthDiscovery> => {
  const discovery = await requestJson<OAuthDiscovery>(
    `${issuer}/.well-known/oauth-authorization-server`,
  );

  if (discovery.issuer !== issuer) {
    throw new Error(i18n._('Twenty returned a different OAuth issuer.'));
  }

  return discovery;
};
