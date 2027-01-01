import { isNonEmptyArray } from 'twenty-shared/utils';

import { ALL_OAUTH_SCOPES } from 'src/engine/core-modules/application/application-oauth/constants/oauth-scopes';

// No scopes means a grant older than their recording, or a client that declares none: reconnecting could not add any
export const resolveGrantedOAuthScopes = (
  scopes: string[] | null | undefined,
): string[] => (isNonEmptyArray(scopes) ? scopes : [...ALL_OAUTH_SCOPES]);
