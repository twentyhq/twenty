import { type AppConnection } from 'twenty-shared/application';

// Wire shape returned to apps from POST /apps/connections/list and /get.
// Re-exported under the `…Dto` suffix to follow the server-side naming
// convention; the canonical shape lives in twenty-shared, except that
// `accessToken` is null when the calling token is bound to a user.
export type AppConnectionDto = Omit<AppConnection, 'accessToken'> & {
  accessToken: string | null;
};
