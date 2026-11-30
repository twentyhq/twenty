import { i18n } from '../shared/i18n';
import { type AuthorizationResponse } from '../types/AuthorizationResponse';
import { type OAuthDiscovery } from '../types/OAuthDiscovery';

export const getAuthorizationCode = ({
  response,
  expectedState,
  discovery,
}: {
  response: AuthorizationResponse;
  expectedState: string;
  discovery: OAuthDiscovery;
}): string => {
  if (response.state !== expectedState) {
    throw new Error(
      i18n._('Invalid authorization state. Try connecting again.'),
    );
  }

  // RFC 9207 mix-up defense: the code must come from the issuer we started with
  const isIssuerRequired =
    discovery.authorization_response_iss_parameter_supported === true ||
    response.issuer !== null;

  if (isIssuerRequired && response.issuer !== discovery.issuer) {
    throw new Error(i18n._('Twenty returned a different OAuth issuer.'));
  }

  if (response.error !== null || response.code === null) {
    throw new Error(i18n._('Twenty connection was canceled.'));
  }

  return response.code;
};
