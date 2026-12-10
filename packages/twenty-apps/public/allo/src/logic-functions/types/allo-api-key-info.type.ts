export type AlloApiKeyInfo = {
  scopes: string[];
  team: { id: string; name: string | null } | null;
};
