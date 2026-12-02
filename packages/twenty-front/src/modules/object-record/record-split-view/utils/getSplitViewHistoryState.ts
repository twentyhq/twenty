import { isNonEmptyString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { SPLIT_VIEW_HISTORY_STATE_KEY } from '@/object-record/record-split-view/constants/SplitViewHistoryStateKey';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';

export const getSplitViewHistoryState = (
  locationState: unknown,
): SplitViewHistoryState => {
  const splitViewHistoryState = isPlainObject(locationState)
    ? locationState[SPLIT_VIEW_HISTORY_STATE_KEY]
    : undefined;

  if (
    !isPlainObject(splitViewHistoryState) ||
    !isNonEmptyString(splitViewHistoryState.initialListPath)
  ) {
    return {};
  }

  return { initialListPath: splitViewHistoryState.initialListPath };
};
