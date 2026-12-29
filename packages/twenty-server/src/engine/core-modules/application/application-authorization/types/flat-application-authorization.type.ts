export type FlatApplicationAuthorization = {
  id: string;
  scopes: string[] | null;
  lastAuthorizedAt: string | null;
  revokedAt: string | null;
};
