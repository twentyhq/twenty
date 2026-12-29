// Few and broad on purpose: `api` lets the client do what the member can do, `profile` only tells it who
// the member is. Detailed permissions (object, field, row) belong to roles.
export const OAUTH_SCOPES = {
  API: 'api',
  PROFILE: 'profile',
} as const;

export type OAuthScope = (typeof OAUTH_SCOPES)[keyof typeof OAUTH_SCOPES];

export const ALL_OAUTH_SCOPES: OAuthScope[] = Object.values(OAUTH_SCOPES);

export const OAUTH_SCOPE_DESCRIPTIONS: Record<OAuthScope, string> = {
  [OAUTH_SCOPES.API]: 'Access workspace data according to the assigned role',
  [OAUTH_SCOPES.PROFILE]: "Read the authenticated user's profile",
};
