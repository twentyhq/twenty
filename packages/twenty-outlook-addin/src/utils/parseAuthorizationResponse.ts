import { type AuthorizationResponse } from '../types/AuthorizationResponse';

export const parseAuthorizationResponse = (
  search: string,
): AuthorizationResponse => {
  const parameters = new URLSearchParams(search);

  return {
    code: parameters.get('code'),
    state: parameters.get('state'),
    issuer: parameters.get('iss'),
    error: parameters.get('error'),
  };
};
