// Few and broad on purpose: detailed permissions belong to roles
export const OAUTH_SCOPES = {
  API: 'api',
  PROFILE: 'profile',
} as const;

export type OAuthScope = (typeof OAUTH_SCOPES)[keyof typeof OAUTH_SCOPES];

export const ALL_OAUTH_SCOPES: OAuthScope[] = Object.values(OAUTH_SCOPES);
