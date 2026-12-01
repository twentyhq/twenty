import { isDefined } from 'twenty-shared/utils';
import { i18n } from '../shared/i18n';
import { type AuthorizationResponse } from '../types/AuthorizationResponse';
import { type OAuthDiscovery } from '../types/OAuthDiscovery';

// The only error a person causes themselves, by declining the consent screen
const ACCESS_DENIED_ERROR = 'access_denied';

export const getAuthorizationCodeOrThrow = ({
  response,
  expectedState,
  discovery,
}: {
  response: AuthorizationResponse;
  expectedState: string;
  discovery: Pick<
    OAuthDiscovery,
    'issuer' | 'authorization_response_iss_parameter_supported'
  >;
}): string => {
  if (response.state !== expectedState) {
    throw new Error(
      i18n._('Invalid authorization state. Try connecting again.'),
    );
  }

  // RFC 9207 mix-up defense: the code must come from the issuer we started with
  const isIssuerRequired =
    (discovery.authorization_response_iss_parameter_supported ?? false) ||
    isDefined(response.issuer);

  if (isIssuerRequired && response.issuer !== discovery.issuer) {
    throw new Error(i18n._('Twenty returned a different OAuth issuer.'));
  }

  if (response.error === ACCESS_DENIED_ERROR) {
    throw new Error(i18n._('Twenty connection was canceled.'));
  }

  if (isDefined(response.error) || !isDefined(response.code)) {
    throw new Error(
      i18n._('Twenty could not complete the sign-in. Try again.'),
    );
  }

  return response.code;
};
