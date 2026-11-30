import { AUTH_DIALOG_PATHS } from '../constants/AUTH_DIALOG_PATHS';
import { type AuthorizationRequest } from '../types/AuthorizationRequest';

export const getAuthCallbackUrl = (origin: string): string =>
  `${origin}${AUTH_DIALOG_PATHS.callback}`;

export const getAuthStartUrl = ({
  origin,
  issuer,
  clientId,
  codeChallenge,
  state,
}: AuthorizationRequest & { origin: string }): string => {
  const parameters = new URLSearchParams({
    issuer,
    clientId,
    codeChallenge,
    state,
  });

  return `${origin}${AUTH_DIALOG_PATHS.start}?${parameters.toString()}`;
};
