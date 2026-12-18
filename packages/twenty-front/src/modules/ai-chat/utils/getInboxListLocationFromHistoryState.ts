import { isString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { isValidReturnToPath } from '@/auth/utils/isValidReturnToPath';

export const getInboxListLocationFromHistoryState = (historyState: unknown) => {
  if (!isPlainObject(historyState)) {
    return null;
  }

  const { inboxListLocation } = historyState;

  return isString(inboxListLocation) && isValidReturnToPath(inboxListLocation)
    ? inboxListLocation
    : null;
};
