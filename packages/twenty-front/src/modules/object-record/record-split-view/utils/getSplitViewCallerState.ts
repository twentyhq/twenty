import { isPlainObject } from 'twenty-shared/utils';

import { SPLIT_VIEW_HISTORY_STATE_KEY } from '@/object-record/record-split-view/constants/SplitViewHistoryStateKey';

export const getSplitViewCallerState = (state: unknown): unknown => {
  const metadata = isPlainObject(state)
    ? state[SPLIT_VIEW_HISTORY_STATE_KEY]
    : undefined;
  return isPlainObject(metadata) && Object.hasOwn(metadata, 'callerState')
    ? metadata.callerState
    : state;
};
