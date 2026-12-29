export type ApplicationTokenGrant = {
  // Undefined when no authorization backs the token, which scopes then do not limit
  scopes: string[] | undefined;
};
