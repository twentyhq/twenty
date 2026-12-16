import { isDefined } from 'twenty-sdk/utils';

import { UnipileRequestError } from 'src/unipile/utils/request-unipile.util';

const NON_FOLLOW_STATE_ERROR_STATUSES = [401, 403, 429];

// Unipile rejects following a followed user, or unfollowing one that is not, with an undocumented client error
export const isUnipileFollowStateError = (error: unknown): boolean =>
  error instanceof UnipileRequestError &&
  isDefined(error.status) &&
  error.status >= 400 &&
  error.status < 500 &&
  !NON_FOLLOW_STATE_ERROR_STATUSES.includes(error.status);
