export type AuthorizationRequest = {
  issuer: string;
  clientId: string;
  codeChallenge: string;
  state: string;
};
