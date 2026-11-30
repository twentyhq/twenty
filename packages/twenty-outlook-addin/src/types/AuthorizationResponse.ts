export type AuthorizationResponse = {
  code: string | null;
  state: string | null;
  issuer: string | null;
  error: string | null;
};
