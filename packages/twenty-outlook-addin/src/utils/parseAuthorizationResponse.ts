import { isNonEmptyString } from '@sniptt/guards';

import { type AuthorizationResponse } from '../types/AuthorizationResponse';

export const parseAuthorizationResponse = (
  search: string,
): AuthorizationResponse => {
  const parameters = new URLSearchParams(search);
  // An empty value such as ?code= counts as missing
  const readParameter = (name: string) => {
    const value = parameters.get(name);

    return isNonEmptyString(value) ? value : null;
  };

  return {
    code: readParameter('code'),
    state: readParameter('state'),
    issuer: readParameter('iss'),
    error: readParameter('error'),
  };
};
